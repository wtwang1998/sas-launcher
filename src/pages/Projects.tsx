import { FolderPlus, Play, Plus } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import type { Issue, Project, SasuserCandidate, View } from '../api'
import { Collapsible } from '../components/Collapsible'
import { NoticeBanner } from '../components/Notice'
import { NoticeArea } from '../components/NoticeArea'
import { PresenceRow } from '../components/PresenceRow'
import { ProjectCard } from '../components/ProjectCard'
import { projectDraft, type ProjectDraft, ProjectForm } from '../components/ProjectForm'
import { configsByRef } from '../lib/config'
import type { Notice } from '../lib/notice'
import { usePresenceRows } from '../lib/presence'
import { useT } from '../i18n/provider'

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
  onFocusSession,
  onLaunchBatch,
  projectNotices,
  onDismissProjectNotice,
}: ProjectsProps) {
  const t = useT()
  const projectRows = usePresenceRows(view.projects)
  const [checked, setChecked] = useState<ReadonlySet<string>>(() => new Set())
  const newProjectButton = useRef<HTMLButtonElement>(null)
  const selected = view.projects
    .filter((project) => checked.has(project.id))
    .map((project) => project.id)
  const allSelected = view.projects.length > 0 && selected.length === view.projects.length
  const editing = (project: Project) => draft?.id === project.id
  // Mirrors the backend guard (`project_running`): a running session for this
  // project already owns its sasuser folder and its log, so a second launch is
  // refused. Saying so on the row beats an error banner after the click.
  const running = new Map(
    view.sessions
      .filter((session) => session.status === 'running' && session.projectId !== null)
      .map((session) => [session.projectId as string, session.id]),
  )

  function toggle(id: string) {
    setChecked((current) => {
      const next = new Set(current)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  function toggleAll() {
    setChecked(allSelected ? new Set() : new Set(view.projects.map((project) => project.id)))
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

      <div className="cards">
        {projectRows.map(({ item: project, state }) => (
          <PresenceRow key={project.id} state={state}>
            <ProjectCard
              project={project}
              config={
                project.config
                  ? (configsByRef(view.configs, project.config) ?? null)
                  : view.defaultConfig
              }
              busy={busy}
              running={running.has(project.id)}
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
        ))}
      </div>
    </>
  )
}
