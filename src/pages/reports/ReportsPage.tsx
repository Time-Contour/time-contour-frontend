import { useCallback, useEffect, useState } from 'react'
import { getReports, type ReportsView } from '../../api/construction'
import { Button } from '../../components/ui/Button'
import { Icon } from '../../components/ui/Icon'
import { Loader } from '../../components/ui/Loader'
import { useAppLayout } from '../../layouts/useAppLayout'

const numberFormat = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 2 })
function dateLabel(value: string) {
  return new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'short', year: 'numeric' })
    .format(new Date(value + 'T12:00:00'))
}

export function ReportsPage() {
  const { selectedProjectId } = useAppLayout()
  const [data, setData] = useState<ReportsView | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const loadReports = useCallback(async () => {
    if (!selectedProjectId) {
      setData(null)
      setLoading(false)
      return
    }
    setLoading(true)
    setError('')
    try {
      setData(await getReports(selectedProjectId))
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Не удалось загрузить отчёты.')
    } finally {
      setLoading(false)
    }
  }, [selectedProjectId])

  useEffect(() => {
    void Promise.resolve().then(() => loadReports())
  }, [loadReports])

  if (loading) return <div className="panel page-loading"><Loader /><span>Загружаем отчёты…</span></div>
  if (error || !data) {
    return <section className="panel empty-section"><Icon name="info" size={30} /><h2>Отчёты недоступны</h2><p>{error || 'Нет данных по выбранному проекту.'}</p><Button secondary onClick={() => void loadReports()}>Повторить</Button></section>
  }

  const maxProgress = Math.max(1, ...data.weeklyProgress.map((point) => point.completedVolume))
  const metrics = [
    { label: 'Сменных отчётов', value: data.reportCount, icon: 'file-text' },
    { label: 'Выполнено объёма', value: numberFormat.format(data.completedVolume), icon: 'check' },
    { label: 'Часов простоя', value: numberFormat.format(data.downtimeHours), icon: 'clock' },
    { label: 'Работ с отчётами', value: data.reportedWorkCount, icon: 'works' },
  ] as const

  return (
    <div className="construction-page">
      <section className="dashboard-metrics report-metrics">
        {metrics.map((metric) => (
          <article className="panel metric-card" key={metric.label}>
            <span className="metric-icon"><Icon name={metric.icon} size={19} /></span>
            <span className="metric-label">{metric.label}</span>
            <strong>{metric.value}</strong>
          </article>
        ))}
      </section>

      <section className="panel dashboard-section progress-section">
        <div className="section-heading"><div><span className="eyebrow">ПРОИЗВОДИТЕЛЬНОСТЬ</span><h2>Выполненный объём по неделям</h2></div></div>
        {data.weeklyProgress.length ? (
          <div className="weekly-chart weekly-chart-tall">
            {data.weeklyProgress.slice(-12).map((point) => (
              <div className="weekly-chart-column" key={point.week}>
                <span className="weekly-chart-value">{numberFormat.format(point.completedVolume)}</span>
                <div className="weekly-chart-track"><span style={{ height: `${Math.max(5, point.completedVolume / maxProgress * 100)}%` }} /></div>
                <small>{point.week}</small>
              </div>
            ))}
          </div>
        ) : <div className="inline-empty"><Icon name="chart" size={20} /><span>Пока нет сменных отчётов для построения динамики.</span></div>}
      </section>

      <section className="panel dashboard-section">
        <div className="section-heading"><div><span className="eyebrow">ПОСЛЕДНИЕ ЗАПИСИ</span><h2>Сменные отчёты</h2></div><span className="table-count">{data.latestReports.length}</span></div>
        {data.latestReports.length ? (
          <div className="report-table-wrap">
            <table className="report-table">
              <thead><tr><th>Дата</th><th>Работа</th><th>Выполнено</th><th>Бригада</th><th>Простой</th><th>Причина</th></tr></thead>
              <tbody>
                {data.latestReports.map((report) => (
                  <tr key={report.id}>
                    <td>{dateLabel(report.reportDate)}</td>
                    <td><strong>{report.workCode || '—'}</strong><small>{report.workTitle || 'Работа'}</small></td>
                    <td>{numberFormat.format(report.completedVolume)}</td>
                    <td>{report.workerCount} чел.</td>
                    <td>{numberFormat.format(report.downtimeHours)} ч</td>
                    <td>{report.downtimeReason || report.comment || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <div className="inline-empty"><Icon name="file-text" size={20} /><span>Отчёты ещё не добавлены.</span></div>}
      </section>
    </div>
  )
}
