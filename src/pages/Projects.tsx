import { FolderPlus, Play, Plus, Search, X } from 'lucide-react'
import {
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react'
import type { Issue, Project, SasuserCandidate, View } from '../api'
import { Collapsible } from '../components/Collapsible'
import { NoticeBanner } from '../components/Notice'
import { NoticeArea } from '../components/NoticeArea'
import { PresenceRow } from '../components/PresenceRow'
import { ProjectCard } from '../components/ProjectCard'
import { projectDraft, type ProjectDraft, ProjectForm } from '../components/ProjectForm'
import { configsByRef } from '../lib/config'
import {
  clampEdgeScrollStep,
  dragScrollRemainingPx,
  dragTargetIndex,
  dropLinePosition,
  edgeScrollDeltaPx,
} from '../lib/edge-scroll'
import { MOTION, prefersReducedMotion } from '../lib/motion'
import { type SearchKey, rankSessions } from '../lib/search'
import type { Notice } from '../lib/notice'
import { moveItem } from '../lib/order'
import { usePresenceRows } from '../lib/presence'
import { useT } from '../i18n/provider'

type DragSession = {
  pointerId: number
  from: number
  startY: number
  lastY: number
  step: number
  top: number
  rects: DOMRect[]
  target: number
  scroller: HTMLElement | null
  scrollStart: number
  frame: number | null
  lastFrameAt: number | null
}

/**
 * contract: The easing the stylesheet uses, so the slide and the CSS transitions agree.
 * A build that cannot resolve the token falls back rather than dropping the animation.
 */
function settleEasing(): string {
  const token = getComputedStyle(document.documentElement).getPropertyValue('--motion-ease').trim()
  return token || 'ease-out'
}

/** contract: Which way a row moves aside to open the slot the dragged row will land in. */
function rowShift(index: number, drag: { from: number; target: number } | null) {
  if (!drag || drag.target === drag.from) return null
  if (drag.target > drag.from) return index > drag.from && index <= drag.target ? 'up' : null
  return index >= drag.target && index < drag.from ? 'down' : null
}

/**
 * contract: The nearest ancestor whose content overflows it is the scroller (the
 * shell's main element). A drag with no scrolling ancestor simply never scrolls.
 */
function findDragScroller(container: HTMLElement): HTMLElement | null {
  let ancestor = container.parentElement
  while (ancestor) {
    if (ancestor.scrollHeight > ancestor.clientHeight) return ancestor
    ancestor = ancestor.parentElement
  }
  return null
}

export type ProjectsProps = {
  view: View
  draft: ProjectDraft | null
  profileCandidates: SasuserCandidate[]
  onBrowseProfile: () => void
  onBrowseFolder: () => void
  onBrowseStartupFile: () => void
  /** contract: What saving or launching this startup file would say, asked by the form. */
  onCheckStartupFile: (path: string, exposed: boolean) => Promise<Issue | null>
  busy: boolean
  notice: Notice | null
  onDismissNotice: () => void
  onDraft: (draft: ProjectDraft | null) => void
  onNewProject: () => void
  onCreateConfiguration: (draft: ProjectDraft) => void
  onSaveProject: (draft: ProjectDraft) => Promise<void>
  onMigrateStartup: (path: string) => Promise<boolean>
  onDeleteProject: (id: string) => Promise<void>
  onLaunchProject: (id: string) => Promise<void>
  /** contract: The list's order, as the ids the page just rendered. */
  onReorderProjects: (ids: string[]) => void
  /** contract: Opens the window of the session a running project already owns. */
  onFocusSession: (id: string) => void
  onLaunchBatch: (ids: string[]) => Promise<void>
  /** contract: Failures that belong to one project, rendered by that project's row. */
  projectNotices: Record<string, Notice>
  onDismissProjectNotice: (projectId: string) => void
}

export function Projects({
  view,
  draft,
  profileCandidates,
  onBrowseProfile,
  onBrowseFolder,
  onBrowseStartupFile,
  onCheckStartupFile,
  busy,
  notice,
  onDismissNotice,
  onDraft,
  onNewProject,
  onCreateConfiguration,
  onSaveProject,
  onMigrateStartup,
  onDeleteProject,
  onLaunchProject,
  onReorderProjects,
  onFocusSession,
  onLaunchBatch,
  projectNotices,
  onDismissProjectNotice,
}: ProjectsProps) {
  const t = useT()
  const projectRows = usePresenceRows(view.projects)
  const [checked, setChecked] = useState<ReadonlySet<string>>(() => new Set())
  const [query, setQuery] = useState('')
  // The syllable dictionary is a chunk of its own, so the page paints without it and a
  // query typed before it lands still matches the raw name.
  const [build, setBuild] = useState<((name: string) => SearchKey) | null>(null)
  const newProjectButton = useRef<HTMLButtonElement>(null)
  const selected = view.projects
    .filter((project) => checked.has(project.id))
    .map((project) => project.id)
  // Search narrows the list; it never reorders it, because the rendered order is the
  // stored order and a drag would then mean two different things.
  const searchKeys = projectRows.map(({ item }) => ({
    id: item.id,
    startedAt: 0,
    key: build ? build(item.name) : { raw: item.name.toLowerCase(), units: [] },
  }))
  const filtering = query.trim() !== ''
  const matched = filtering ? new Set(rankSessions(searchKeys, query).map((hit) => hit.id)) : null
  const shownRows =
    matched === null ? projectRows : projectRows.filter(({ item }) => matched.has(item.id))
  const shownIds = shownRows.map(({ item }) => item.id)
  const allSelected = shownIds.length > 0 && shownIds.every((id) => checked.has(id))
  useEffect(() => {
    let alive = true
    const load = () => {
      void import('../lib/syllables').then((module) => {
        if (alive) setBuild(() => module.buildKey)
      })
    }
    const idle = (window as Window & { requestIdleCallback?: (callback: () => void) => number })
      .requestIdleCallback
    if (typeof idle === 'function') idle(load)
    else load()
    return () => {
      alive = false
    }
  }, [])

  const editing = (project: Project) => draft?.id === project.id
  // Mirrors the backend guard (`project_running`): a running session for this
  // project already owns its sasuser folder and its log, so a second launch is
  // refused. Saying so on the row beats an error banner after the click.
  const running = new Map(
    view.sessions
      .filter((session) => session.status === 'running' && session.projectId !== null)
      .map((session) => [session.projectId as string, session.id]),
  )

  // The rendered order is the stored order, so a move is index maths on this list alone:
  // the page never reorders itself, it asks the store and re-renders the answer.
  const rowIds = projectRows.map(({ item }) => item.id)

  function moveTo(from: number, to: number) {
    if (to < 0 || to >= rowIds.length || to === from) return
    onReorderProjects(moveItem(rowIds, from, to))
  }

  /** contract: The handle's arrow keys; a key that is not a move is left to the page. */
  function gripKeyDown(event: ReactKeyboardEvent<HTMLButtonElement>, index: number) {
    const last = rowIds.length - 1
    const target =
      event.key === 'ArrowUp'
        ? index - 1
        : event.key === 'ArrowDown'
          ? index + 1
          : event.key === 'Home'
            ? 0
            : event.key === 'End'
              ? last
              : null
    if (target === null) return
    event.preventDefault()
    moveTo(index, target)
  }

  const cardsRef = useRef<HTMLDivElement>(null)
  /**
   * why: A pointer move arrives far faster than React re-renders, so the session lives in
   * a ref and only what the stylesheet has to know (which row is lifted, which slot is
   * open) is state. The rects are measured once at pointerdown: while the drag runs the
   * rows only translate, so the slot pitch the press found stays the true one.
   */
  const dragSession = useRef<DragSession | null>(null)
  const [dragging, setDragging] = useState<{
    from: number
    target: number
    pastEnd: boolean
  } | null>(null)
  /**
   * contract: Where the row has to slide to once the drag styling goes: the gap between
   * where the pointer left it and the slot it now owns.
   */
  const settle = useRef<{ index: number; delta: number } | null>(null)

  const endDrag = useCallback(() => {
    const session = dragSession.current
    if (session && session.frame !== null) cancelAnimationFrame(session.frame)
    dragSession.current = null
    setDragging(null)
  }, [])

  const scrollDeltaOf = useCallback(
    (session: DragSession) =>
      session.scroller ? session.scroller.scrollTop - session.scrollStart : 0,
    [],
  )

  /**
   * why: The imperative bits come off only after the commit that drops the drag classes.
   * Clearing them first moved the row before React had re-rendered the new order, which is
   * exactly the snap-back the release must not show. The slide then runs from where the
   * pointer left the row into the slot it now owns.
   */
  useLayoutEffect(() => {
    if (dragging) return
    const container = cardsRef.current
    if (!container) return
    container.removeAttribute('data-dragging')
    container.style.removeProperty('--drag-step')
    container.style.removeProperty('--drop-y')
    for (const row of Array.from(container.children)) {
      if (row instanceof HTMLElement) row.style.removeProperty('--drag-y')
    }
    const pending = settle.current
    settle.current = null
    if (!pending || prefersReducedMotion() || Math.abs(pending.delta) < 1) return
    const row = container.children[pending.index]
    if (!(row instanceof HTMLElement)) return
    for (const animation of row.getAnimations()) animation.cancel()
    row.animate([{ transform: `translateY(${pending.delta}px)` }, { transform: 'translateY(0)' }], {
      duration: MOTION.fast,
      easing: settleEasing(),
    })
  }, [dragging])

  /** contract: Escape or a lost pointer cancels: nothing is written, the row slides home. */
  const cancelDrag = useCallback(() => {
    const session = dragSession.current
    if (session) {
      settle.current = {
        index: session.from,
        delta: session.lastY - session.startY + scrollDeltaOf(session),
      }
    }
    endDrag()
  }, [endDrag, scrollDeltaOf])

  /** contract: Escape cancels the drag; nothing is written and the row springs back. */
  useEffect(() => {
    if (!dragging) return
    const cancel = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      event.preventDefault()
      cancelDrag()
    }
    window.addEventListener('keydown', cancel)
    return () => window.removeEventListener('keydown', cancel)
  }, [dragging, cancelDrag])

  function gripPointerDown(event: PointerEvent<HTMLButtonElement>, index: number) {
    const container = cardsRef.current
    if (event.button !== 0 || !container) return
    const rects = Array.from(container.children, (row) => row.getBoundingClientRect())
    if (rects.length !== rowIds.length) return
    // One slot is a row plus the gap under it, which the last row does not have.
    const step =
      index + 1 < rects.length ? rects[index + 1].top - rects[index].top : rects[index].height + 10
    container.style.setProperty('--drag-step', `${step}px`)
    container.dataset.dragging = 'true'
    const scroller = findDragScroller(container)
    dragSession.current = {
      pointerId: event.pointerId,
      from: index,
      startY: event.clientY,
      lastY: event.clientY,
      step,
      top: container.getBoundingClientRect().top,
      rects,
      target: index,
      scroller,
      scrollStart: scroller?.scrollTop ?? 0,
      frame: null,
      lastFrameAt: null,
    }
    // The capture sits on the list, which owns the move and release handlers: a drag that
    // leaves the handle still belongs to this list.
    container.setPointerCapture(event.pointerId)
    setDragging({ from: index, target: index, pastEnd: false })
  }

  /**
   * contract: The drop line and the shifted rows follow the target, wherever it came
   * from: a pointer move, or an auto-scroll frame while held at the edge.
   */
  const applyDragTarget = (target: number) => {
    const session = dragSession.current
    const container = cardsRef.current
    if (!session || !container) return
    const { topPx, pastEnd } = dropLinePosition(
      session.rects,
      target,
      session.top,
      session.lastY,
      scrollDeltaOf(session),
      session.from,
      session.step,
    )
    session.target = target
    container.style.setProperty('--drop-y', `${topPx}px`)
    setDragging((current) =>
      current && current.target === target && current.pastEnd === pastEnd
        ? current
        : { from: session.from, target, pastEnd },
    )
  }

  // While the pointer stays in the edge zone the list keeps scrolling a frame at
  // a time, and the dragged row keeps following the pointer as the content moves.
  function runEdgeScrollFrame(timestamp: number) {
    const session = dragSession.current
    const scroller = session?.scroller
    if (!session || !scroller) return
    if (session.lastFrameAt === null) {
      session.lastFrameAt = timestamp
      session.frame = window.requestAnimationFrame(runEdgeScrollFrame)
      return
    }
    const dtMs = timestamp - session.lastFrameAt
    session.lastFrameAt = timestamp
    const rect = scroller.getBoundingClientRect()
    // The frozen rects bound the scroll: the live scrollable size grows with the
    // dragged row's own transform, so clamping to it would never engage.
    const step = clampEdgeScrollStep(
      edgeScrollDeltaPx({
        pointerY: session.lastY,
        viewportTop: rect.top,
        viewportBottom: rect.bottom,
        dtMs,
      }),
      dragScrollRemainingPx(session.rects, rect.top, rect.bottom, scrollDeltaOf(session)),
    )
    if (step === 0) {
      session.frame = null
      session.lastFrameAt = null
      return
    }
    scroller.scrollTop = Math.max(0, scroller.scrollTop + step)
    const row = cardsRef.current?.children[session.from]
    if (row instanceof HTMLElement) {
      row.style.setProperty(
        '--drag-y',
        `${session.lastY - session.startY + scrollDeltaOf(session)}px`,
      )
    }
    applyDragTarget(dragTargetIndex(session.rects, session.lastY, scrollDeltaOf(session)))
    session.frame = window.requestAnimationFrame(runEdgeScrollFrame)
  }

  const ensureEdgeScrollLoop = () => {
    const session = dragSession.current
    if (!session?.scroller || session.frame !== null) return
    session.lastFrameAt = null
    session.frame = window.requestAnimationFrame(runEdgeScrollFrame)
  }

  function gripPointerMove(event: PointerEvent<HTMLDivElement>) {
    const session = dragSession.current
    const container = cardsRef.current
    if (!session || !container || event.pointerId !== session.pointerId) return
    // The target is the last row whose middle the pointer has passed, so rows swap as soon
    // as the pointer clears a neighbour's centre rather than at its edge.
    session.lastY = event.clientY
    const row = container.children[session.from]
    if (row instanceof HTMLElement) {
      row.style.setProperty(
        '--drag-y',
        `${event.clientY - session.startY + scrollDeltaOf(session)}px`,
      )
    }
    applyDragTarget(dragTargetIndex(session.rects, event.clientY, scrollDeltaOf(session)))
    ensureEdgeScrollLoop()
  }

  function gripPointerUp(event: PointerEvent<HTMLDivElement>) {
    const session = dragSession.current
    if (!session || event.pointerId !== session.pointerId) return
    const { from, target, step } = session
    // The row sits where the pointer left it, and the slot it will own is (target - from)
    // slots away, so the slide covers that difference. Landing on its own slot leaves the
    // pointer's offset, which is the same sum with target === from.
    settle.current = {
      index: target,
      delta: session.lastY - session.startY + scrollDeltaOf(session) - (target - from) * step,
    }
    endDrag()
    moveTo(from, target)
  }

  function toggle(id: string) {
    setChecked((current) => {
      const next = new Set(current)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  // Select all means the rows on screen: with a filter up, checking projects the reader
  // cannot see would make the launch count argue with the list.
  function toggleAll() {
    const next = new Set(checked)
    for (const id of shownIds) {
      if (allSelected) next.delete(id)
      else next.add(id)
    }
    setChecked(next)
  }

  async function launchSelected() {
    await onLaunchBatch(selected)
  }

  const newProjectOpen = draft !== null && draft.id === null
  // After the panel collapses (cancel, successful save) focus returns to the button that
  // opened it. Stay out when something else took focus, e.g. a click on another card.
  const wasNewProjectOpen = useRef(newProjectOpen)
  useEffect(() => {
    if (wasNewProjectOpen.current && !newProjectOpen) {
      const active = document.activeElement
      if (!active || active === document.body) {
        newProjectButton.current?.focus({ preventScroll: true })
      }
    }
    wasNewProjectOpen.current = newProjectOpen
  }, [newProjectOpen])

  /** contract: Clicking a row opens that row's form; clicking it again closes it. */
  function toggleEditor(project: Project) {
    if (draft?.id === project.id) {
      onDraft(null)
      return
    }
    onDraft(projectDraft(project))
  }

  return (
    <>
      <header className="page-head">
        <div>
          <h1>{t('nav.projects')}</h1>
          <p>{t('nav.projectsHelp')}</p>
        </div>
        <button
          type="button"
          ref={newProjectButton}
          className="button primary"
          disabled={busy || newProjectOpen}
          onClick={() => onNewProject()}
        >
          <Plus size={17} aria-hidden="true" />
          {t('project.newProject')}
        </button>
      </header>

      <NoticeArea open={notice?.target === 'page'}>
        {notice?.target === 'page' ? (
          <NoticeBanner notice={notice} onDismiss={onDismissNotice} className="page-notice" />
        ) : null}
      </NoticeArea>

      {view.projects.length > 0 && (
        <div className="project-search">
          <Search className="project-search-icon" size={15} aria-hidden="true" />
          <input
            type="search"
            className="project-search-field"
            aria-label={t('project.search')}
            placeholder={t('project.search')}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
          {query !== '' && (
            <button
              type="button"
              className="icon-button"
              aria-label={t('common.clear')}
              onClick={() => setQuery('')}
            >
              <X size={14} aria-hidden="true" />
            </button>
          )}
        </div>
      )}

      <Collapsible open={newProjectOpen} className="new-project-slot">
        {draft && draft.id === null ? (
          <section className="panel edit-panel">
            <h2>{t('project.newProject')}</h2>
            <ProjectForm
              draft={draft}
              configs={view.configs}
              defaultConfig={view.defaultConfig}
              profileCandidates={profileCandidates}
              busy={busy}
              submitLabel={t('project.saveProject')}
              onChange={onDraft}
              onCancel={() => onDraft(null)}
              onCreateConfiguration={() => onCreateConfiguration(draft)}
              onBrowseProfile={onBrowseProfile}
              onBrowseFolder={onBrowseFolder}
              onBrowseStartupFile={onBrowseStartupFile}
              onCheckStartupFile={onCheckStartupFile}
              onMigrateStartup={() => onMigrateStartup(draft.startupFile)}
              onSubmit={(next) => void onSaveProject(next)}
              notice={
                notice?.target === 'form' ? (
                  <NoticeBanner
                    notice={notice}
                    onDismiss={onDismissNotice}
                    onRetry={() => void onSaveProject(draft)}
                    className="form-notice"
                  />
                ) : null
              }
            />
          </section>
        ) : null}
      </Collapsible>

      {view.projects.length > 0 && (
        <div className="batch-bar">
          <label className="project-checkbox">
            <input
              type="checkbox"
              checked={allSelected}
              disabled={busy}
              ref={(input) => {
                if (input) input.indeterminate = !allSelected && selected.length > 0
              }}
              onChange={toggleAll}
            />
            {t('project.checkAll')}
          </label>
          <button
            type="button"
            className="button launch"
            disabled={busy || selected.length === 0}
            onClick={() => void launchSelected()}
          >
            <Play size={16} aria-hidden="true" />
            {t('project.launchSelected', { count: selected.length })}
          </button>
        </div>
      )}

      {view.projects.length === 0 && !draft && (
        <div className="empty panel">
          <span className="empty-icon">
            <FolderPlus size={31} strokeWidth={1.5} aria-hidden="true" />
          </span>
          <h2>{t('project.noProjects')}</h2>
          <p>{t('project.noProjectsHelp')}</p>
          <button type="button" className="button" disabled={busy} onClick={() => onNewProject()}>
            <FolderPlus size={17} aria-hidden="true" />
            {t('project.firstProject')}
          </button>
        </div>
      )}

      {filtering && shownRows.length === 0 && (
        <p className="project-search-empty">{t('project.searchEmpty', { query })}</p>
      )}

      <div
        className="cards"
        ref={cardsRef}
        onPointerMove={gripPointerMove}
        onPointerUp={gripPointerUp}
        onPointerCancel={cancelDrag}
      >
        {shownRows.map(({ item: project, state }, index) => {
          const shift = rowShift(index, dragging)
          return (
            <PresenceRow
              key={project.id}
              state={state}
              className={
                dragging?.from === index ? 'is-dragging' : shift ? `is-shifted-${shift}` : ''
              }
            >
              <ProjectCard
                project={project}
                config={
                  project.config
                    ? (configsByRef(view.configs, project.config) ?? null)
                    : view.defaultConfig
                }
                busy={busy}
                running={running.has(project.id)}
                drag={
                  filtering
                    ? undefined
                    : {
                        label: t('project.dragHandle', {
                          name: project.name,
                          index: index + 1,
                          total: projectRows.length,
                        }),
                        dragging: dragging?.from === index,
                        onPointerDown: (event) => gripPointerDown(event, index),
                        onKeyDown: (event) => gripKeyDown(event, index),
                      }
                }
                checked={checked.has(project.id)}
                editing={editing(project)}
                onCheck={() => toggle(project.id)}
                onToggle={() => toggleEditor(project)}
                onDelete={() => void onDeleteProject(project.id)}
                onLaunch={() => void onLaunchProject(project.id)}
                onFocus={() => {
                  const session = running.get(project.id)
                  if (session) onFocusSession(session)
                }}
                notice={
                  projectNotices[project.id] ? (
                    <NoticeBanner
                      notice={projectNotices[project.id]}
                      compact
                      onDismiss={() => onDismissProjectNotice(project.id)}
                      className="card-notice"
                    />
                  ) : null
                }
              >
                {editing(project) && draft && (
                  <ProjectForm
                    draft={draft}
                    configs={view.configs}
                    defaultConfig={view.defaultConfig}
                    profileCandidates={profileCandidates}
                    busy={busy}
                    running={running.has(project.id)}
                    submitLabel={t('project.saveProject')}
                    onChange={onDraft}
                    onCancel={() => onDraft(null)}
                    onCreateConfiguration={() => onCreateConfiguration(draft)}
                    onBrowseProfile={onBrowseProfile}
                    onBrowseFolder={onBrowseFolder}
                    onBrowseStartupFile={onBrowseStartupFile}
                    onCheckStartupFile={onCheckStartupFile}
                    onMigrateStartup={() => onMigrateStartup(draft.startupFile)}
                    onSubmit={(next) => void onSaveProject(next)}
                    notice={
                      notice?.target === 'form' ? (
                        <NoticeBanner
                          notice={notice}
                          onDismiss={onDismissNotice}
                          onRetry={() => void onSaveProject(draft)}
                          className="form-notice"
                        />
                      ) : null
                    }
                  />
                )}
              </ProjectCard>
            </PresenceRow>
          )
        })}
        {dragging && (dragging.target !== dragging.from || dragging.pastEnd) && (
          <span className="drop-line" aria-hidden="true" />
        )}
      </div>
    </>
  )
}
