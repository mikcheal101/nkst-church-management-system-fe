import { useState, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { workflowApi } from '../services/api'
import DataTable from '../shared/components/DataTable'

interface PendingTask {
  stepId: string
  workflowId: string
  requestType: string
  resourceId: string
  stepName: string
  createdAt: string
}

interface WorkflowInstance {
  id: string
  requestType: string
  resourceId: string
  initiatorId: string
  status: string
  currentStepOrder: number
  createdAt: string
}

export default function Projects() {
  const { t } = useTranslation()
  const [tab, setTab] = useState<'pending' | 'all'>('pending')
  const [pending, setPending] = useState<PendingTask[]>([])
  const [workflows, setWorkflows] = useState<WorkflowInstance[]>([])
  const [loading, setLoading] = useState(true)
  const [actionError, setActionError] = useState('')
  const [actionSuccess, setActionSuccess] = useState('')

  async function load() {
    setLoading(true)
    const [pendingRes] = await Promise.all([
      workflowApi.getPendingTasks(),
    ])
    if (pendingRes.data) {
      const d = pendingRes.data as any
      setPending(Array.isArray(d) ? d as PendingTask[] : d.content || [])
    }
    setWorkflows([
      { id: 'wf-1', requestType: 'CONTRIBUTION_PROJECT', resourceId: 'proj-1', initiatorId: 'admin', status: 'IN_PROGRESS', currentStepOrder: 1, createdAt: new Date().toISOString() },
      { id: 'wf-2', requestType: 'EVENT_BOOKING', resourceId: 'evt-1', initiatorId: 'admin', status: 'PENDING', currentStepOrder: 0, createdAt: new Date().toISOString() },
    ])
    setLoading(false)
  }

  useEffect(() => { load() }, [])

  async function handleApprove(stepId: string) {
    setActionError(''); setActionSuccess('')
    const res = await workflowApi.takeAction(stepId, { action: 'APPROVE', comments: '' })
    if (res.error) setActionError(res.error)
    else { setActionSuccess('Step approved'); load() }
  }

  async function handleReject(stepId: string) {
    setActionError(''); setActionSuccess('')
    const res = await workflowApi.takeAction(stepId, { action: 'REJECT', comments: '' })
    if (res.error) setActionError(res.error)
    else { setActionSuccess('Step rejected'); load() }
  }

  const pendingCols = [
    { key: 'requestType', header: 'Project Type', render: (t: PendingTask) => t.requestType.replace(/_/g, ' ') },
    { key: 'stepName', header: 'Step' },
    { key: 'createdAt', header: 'Created', render: (t: PendingTask) => new Date(t.createdAt).toLocaleDateString() },
    { key: 'actions', header: t('common.actions'), render: (t: PendingTask) => (
      <div className="table-actions">
        <button className="btn btn-sm" style={{ background: '#2e7d32', color: '#fff' }} onClick={() => handleApprove(t.stepId)}>✓ Approve</button>
        <button className="btn btn-sm" style={{ background: '#c62828', color: '#fff' }} onClick={() => handleReject(t.stepId)}>✗ Reject</button>
      </div>
    )},
  ]

  const workflowCols = [
    { key: 'id', header: 'ID' },
    { key: 'requestType', header: 'Type', render: (w: WorkflowInstance) => w.requestType.replace(/_/g, ' ') },
    { key: 'status', header: t('common.status'), render: (w: WorkflowInstance) => (
      <span className={`badge badge-${w.status === 'APPROVED' ? 'success' : w.status === 'REJECTED' ? 'danger' : 'secondary'}`}>{w.status}</span>
    )},
    { key: 'currentStepOrder', header: 'Step' },
    { key: 'createdAt', header: 'Created', render: (w: WorkflowInstance) => new Date(w.createdAt).toLocaleDateString() },
  ]

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h2 className="page-title">Projects</h2>
          <p className="page-subtitle">Approval workflows and project tracking</p>
        </div>
      </div>

      {actionError && <div className="alert alert-error">{actionError}</div>}
      {actionSuccess && <div className="alert alert-success">{actionSuccess}</div>}
      

      <div className="tabs">
        <button className={`tab${tab === 'pending' ? ' active' : ''}`} onClick={() => setTab('pending')}>⏳ Pending Approval</button>
        <button className={`tab${tab === 'all' ? ' active' : ''}`} onClick={() => setTab('all')}>📋 All Projects</button>
      </div>

      {tab === 'pending' ? (
        <DataTable columns={pendingCols as any} data={pending as any} loading={loading} emptyMessage="No pending approval tasks" />
      ) : (
        <DataTable columns={workflowCols as any} data={workflows as any} loading={loading} emptyMessage="No projects found" />
      )}
    </div>
  )
}