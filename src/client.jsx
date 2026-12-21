import * as React from 'react'

const API = '/api/dsh-redis-context'
const ALL = '__all__'
const STYLE_ID = 'dsh-redis-context/styles.css'
const MAX_CONTENT = 20000
const MAX_TTL = 31536000

/* ------------------------------------------------------------------ */
/* helpers                                                             */
/* ------------------------------------------------------------------ */

async function post(path, body) {
  const response = await fetch(`${API}${path}`, {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body ?? {}),
  })
  let payload
  try {
    payload = await response.json()
  } catch {
    throw new Error(`服务返回异常（HTTP ${response.status}）`)
  }
  if (!response.ok && payload?.ok !== false) {
    throw new Error(`请求失败（HTTP ${response.status}）`)
  }
  return payload
}

function formatNumber(value) {
  const number = Number(value) || 0
  return number.toLocaleString('zh-CN')
}

function formatAbsolute(iso) {
  if (!iso) return '—'
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return String(iso)
  return date.toLocaleString('zh-CN', { hour12: false })
}

function formatRelative(iso, now = Date.now()) {
  if (!iso) return '—'
  const time = new Date(iso).getTime()
  if (Number.isNaN(time)) return String(iso)
  const diff = now - time
  if (diff <= 0) return '刚刚'
  const seconds = Math.floor(diff / 1000)
  if (seconds < 60) return '刚刚'
  const minutes = Math.floor(seconds / 60)
  if (minutes < 60) return `${minutes} 分钟前`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours} 小时前`
  const days = Math.floor(hours / 24)
  if (days < 30) return `${days} 天前`
  const date = new Date(time)
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

function formatTtl(seconds) {
  if (seconds === null || seconds === undefined) return '永久'
  if (seconds <= 0) return '已过期'
  const days = Math.floor(seconds / 86400)
  const hours = Math.floor((seconds % 86400) / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)
  if (days > 0) return `${days} 天${hours > 0 ? ` ${hours} 小时` : ''}`
  if (hours > 0) return `${hours} 小时${minutes > 0 ? ` ${minutes} 分` : ''}`
  if (minutes > 0) return `${minutes} 分钟`
  return `${seconds} 秒`
}

function remainingTtl(entry, fetchedAt, now) {
  if (!entry || typeof entry.ttlSeconds !== 'number' || entry.ttlSeconds <= 0) return null
  const fetched = fetchedAt ? new Date(fetchedAt).getTime() : now
  const elapsed = Math.max(0, Math.floor((now - fetched) / 1000))
  return Math.max(0, entry.ttlSeconds - elapsed)
}

function splitTags(text) {
  const seen = new Set()
  const tags = []
  for (const raw of String(text || '').split(/[,，\n]/)) {
    const tag = raw.trim()
    if (!tag || seen.has(tag)) continue
    seen.add(tag)
    tags.push(tag)
  }
  return tags
}

function compareText(a, b) {
  return String(a || '').localeCompare(String(b || ''))
}

/* ------------------------------------------------------------------ */
/* icons                                                               */
/* ------------------------------------------------------------------ */

function Icon({ name, size = 16, className = '' }) {
  const common = {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.8,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    'aria-hidden': true,
    className: `dshrc-icon ${className}`,
  }
  switch (name) {
    case 'database':
      return (
        <svg {...common}>
          <ellipse cx="12" cy="5" rx="7" ry="3" />
          <path d="M5 5v6c0 1.7 3.1 3 7 3s7-1.3 7-3V5" />
          <path d="M5 11v6c0 1.7 3.1 3 7 3s7-1.3 7-3v-6" />
        </svg>
      )
    case 'search':
      return (
        <svg {...common}>
          <circle cx="11" cy="11" r="6.5" />
          <path d="m16 16 4.5 4.5" />
        </svg>
      )
    case 'plus':
      return (
        <svg {...common}>
          <path d="M12 5v14M5 12h14" />
        </svg>
      )
    case 'refresh':
      return (
        <svg {...common}>
          <path d="M20 7v5h-5" />
          <path d="M4 17v-5h5" />
          <path d="M6.1 8.2A7 7 0 0 1 18.7 9" />
          <path d="M17.9 15.8A7 7 0 0 1 5.3 15" />
        </svg>
      )
    case 'trash':
      return (
        <svg {...common}>
          <path d="M4 7h16" />
          <path d="M9 7V4h6v3" />
          <path d="M6 7l1 13h10l1-13" />
          <path d="M10 11v5M14 11v5" />
        </svg>
      )
    case 'edit':
      return (
        <svg {...common}>
          <path d="M4 20h4l10.5-10.5a2.1 2.1 0 0 0-3-3L5 17v3Z" />
          <path d="m13.5 6.5 3 3" />
        </svg>
      )
    case 'close':
      return (
        <svg {...common}>
          <path d="M6 6l12 12M18 6 6 18" />
        </svg>
      )
    case 'copy':
      return (
        <svg {...common}>
          <rect x="9" y="9" width="11" height="11" rx="2" />
          <path d="M5 15V6a2 2 0 0 1 2-2h9" />
        </svg>
      )
    case 'tag':
      return (
        <svg {...common}>
          <path d="M20 13 13 20l-9-9V4h7l9 9Z" />
          <circle cx="8" cy="8" r="1.2" fill="currentColor" stroke="none" />
        </svg>
      )
    case 'clock':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="8.5" />
          <path d="M12 7v5l3 2" />
        </svg>
      )
    case 'download':
      return (
        <svg {...common}>
          <path d="M12 4v11" />
          <path d="m7.5 11 4.5 4.5 4.5-4.5" />
          <path d="M5 20h14" />
        </svg>
      )
    case 'alert':
      return (
        <svg {...common}>
          <path d="M12 4 3 20h18L12 4Z" />
          <path d="M12 10v4" />
          <circle cx="12" cy="17" r=".8" fill="currentColor" stroke="none" />
        </svg>
      )
    case 'layers':
      return (
        <svg {...common}>
          <path d="m12 4 8 4-8 4-8-4 8-4Z" />
          <path d="m4 12 8 4 8-4" />
          <path d="m4 16 8 4 8-4" />
        </svg>
      )
    case 'check':
      return (
        <svg {...common}>
          <path d="m5 12 4.5 4.5L19 7" />
        </svg>
      )
    case 'server':
      return (
        <svg {...common}>
          <rect x="4" y="5" width="16" height="6" rx="2" />
          <rect x="4" y="13" width="16" height="6" rx="2" />
          <path d="M8 8h.01M8 16h.01" />
        </svg>
      )
    default:
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="8" />
        </svg>
      )
  }
}

function ImportanceDots({ value = 3 }) {
  const count = Math.max(1, Math.min(5, Number(value) || 3))
  const tone = count >= 4 ? 'high' : count <= 2 ? 'low' : ''
  return (
    <span className={`dshrc-imp ${tone}`} title={`重要度 ${count}/5`} aria-label={`重要度 ${count}/5`}>
      {[1, 2, 3, 4, 5].map((index) => (
        <span key={index} className={`dshrc-imp-dot ${index <= count ? 'on' : ''}`} />
      ))}
    </span>
  )
}

function ConnectionPill({ error, loading, redis }) {
  const state = loading ? 'loading' : error ? 'off' : 'on'
  const label = loading ? '连接中…' : error ? '连接失败' : '已连接'
  return (
    <span className={`dshrc-conn ${state}`} title={error || (redis?.url ? `Redis：${redis.url}` : 'Redis')}>
      <span className={`dshrc-dot ${state}`} />
      <span>{label}</span>
      {redis?.url ? <span className="dshrc-conn-url">{redis.url.replace(/^rediss?:\/\//, '')}</span> : null}
    </span>
  )
}

function StatCard({ icon, label, value, sub, tone }) {
  return (
    <div className={`dshrc-stat ${tone ? `dshrc-stat-${tone}` : ''}`}>
      <div className="dshrc-stat-label">
        <Icon name={icon} size={13} />
        <span>{label}</span>
      </div>
      <div className="dshrc-stat-value">{value}</div>
      <div className="dshrc-stat-sub">{sub}</div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* record card                                                         */
/* ------------------------------------------------------------------ */

function RecordCard({ entry, active, now, fetchedAt, onOpen, onEdit, onDelete }) {
  const ttl = remainingTtl(entry, fetchedAt, now)
  const tags = entry.tags || []
  const preview = entry.content || ''
  function handleKeyDown(event) {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      onOpen(entry)
    }
  }
  return (
    <article
      className={`dshrc-card ${active ? 'active' : ''}`}
      role="button"
      tabIndex={0}
      aria-pressed={active}
      onClick={() => onOpen(entry)}
      onKeyDown={handleKeyDown}
    >
      <div className="dshrc-card-head">
        <div className="dshrc-key">{entry.key}</div>
        <ImportanceDots value={entry.importance} />
      </div>
      <div className="dshrc-card-meta">
        <span className="dshrc-ns-badge" title={`namespace：${entry.namespace}`}>{entry.namespace}</span>
        {ttl !== null ? (
          <span className={`dshrc-ttl ${ttl <= 86400 ? 'warn' : ''}`} title="剩余 TTL">
            <Icon name="clock" size={11} /> {ttl <= 0 ? '已过期' : `剩余 ${formatTtl(ttl)}`}
          </span>
        ) : (
          <span className="dshrc-ttl">永久</span>
        )}
        <span className="dshrc-meta-char">{preview.length.toLocaleString('zh-CN')} 字</span>
      </div>
      <div className="dshrc-card-content">{preview || '（空正文）'}</div>
      {tags.length > 0 ? (
        <div className="dshrc-tags">
          {tags.slice(0, 8).map((tag) => <span key={tag} className="dshrc-tag">#{tag}</span>)}
          {tags.length > 8 ? <span className="dshrc-tag dshrc-tag-more">+{tags.length - 8}</span> : null}
        </div>
      ) : null}
      <div className="dshrc-card-foot">
        <span className="dshrc-card-time" title={formatAbsolute(entry.updatedAt)}>
          <Icon name="clock" size={11} /> 更新于 {formatRelative(entry.updatedAt, now)}
        </span>
        <span className="dshrc-card-actions">
          <button
            type="button"
            className="dshrc-icon-btn"
            title="编辑"
            aria-label={`编辑 ${entry.key}`}
            onClick={(event) => {
              event.stopPropagation()
              onEdit(entry)
            }}
          >
            <Icon name="edit" size={14} />
          </button>
          <button
            type="button"
            className="dshrc-icon-btn danger"
            title="删除"
            aria-label={`删除 ${entry.key}`}
            onClick={(event) => {
              event.stopPropagation()
              onDelete(entry)
            }}
          >
            <Icon name="trash" size={14} />
          </button>
        </span>
      </div>
    </article>
  )
}

/* ------------------------------------------------------------------ */
/* detail / editor                                                     */
/* ------------------------------------------------------------------ */

function toggleTag(form, updateForm, tag) {
  const tags = splitTags(form.tagsText)
  if (tags.includes(tag)) {
    updateForm({ tagsText: tags.filter((item) => item !== tag).join(', ') })
  } else {
    updateForm({ tagsText: [...tags, tag].join(', ') })
  }
}

function RecordForm({ mode, form, updateForm, onSave, onCancel, saving, namespaces, allTags }) {
  if (!form) return null
  const isEdit = mode === 'edit'
  const ttlValue = String(form.ttlSeconds ?? '').trim()
  const ttlPresets = [
    { label: '永久', value: '' },
    { label: '1 小时', value: '3600' },
    { label: '1 天', value: '86400' },
    { label: '7 天', value: '604800' },
    { label: '30 天', value: '2592000' },
  ]
  return (
    <form className="dshrc-form" onSubmit={onSave}>
      <div className="dshrc-detail-head">
        <div className="dshrc-detail-heading">
          <div className="dshrc-detail-title">{isEdit ? '编辑记录' : '新建记录'}</div>
          <div className="dshrc-muted">
            {isEdit ? '保存后会更新 updatedAt；修改 namespace / key 会移动记录。' : '写入 Redis 后，Agent 可通过 redis-context 立即检索到。'}
          </div>
        </div>
        <button type="button" className="dshrc-icon-btn" onClick={onCancel} aria-label="关闭">
          <Icon name="close" size={16} />
        </button>
      </div>
      <div className="dshrc-row dshrc-row-2">
        <div className="dshrc-field">
          <label className="dshrc-label" htmlFor="dshrc-ns">namespace</label>
          <input
            id="dshrc-ns"
            className="dshrc-input"
            list="dshrc-ns-list"
            value={form.namespace}
            onChange={(event) => updateForm({ namespace: event.target.value })}
            placeholder="global"
            maxLength={64}
          />
          <datalist id="dshrc-ns-list">
            {namespaces.map((item) => <option key={item.name} value={item.name} />)}
          </datalist>
        </div>
        <div className="dshrc-field">
          <label className="dshrc-label" htmlFor="dshrc-key">key <span className="dshrc-hint">稳定标识</span></label>
          <input
            id="dshrc-key"
            className="dshrc-input dshrc-mono"
            value={form.key}
            onChange={(event) => updateForm({ key: event.target.value })}
            placeholder="user.language"
            maxLength={128}
            autoFocus={!isEdit}
          />
        </div>
      </div>
      <div className="dshrc-field">
        <label className="dshrc-label" htmlFor="dshrc-content">
          正文 <span className="dshrc-hint">{String(form.content || '').length} / {MAX_CONTENT}</span>
        </label>
        <textarea
          id="dshrc-content"
          className="dshrc-textarea"
          value={form.content}
          onChange={(event) => updateForm({ content: event.target.value })}
          placeholder="写清结论与必要背景，例如：用户偏好简洁的中文回答。"
          maxLength={MAX_CONTENT}
          rows={9}
        />
      </div>
      <div className="dshrc-field">
        <label className="dshrc-label" htmlFor="dshrc-tags">
          标签 <span className="dshrc-hint">逗号分隔，最多 20 个</span>
        </label>
        <input
          id="dshrc-tags"
          className="dshrc-input"
          value={form.tagsText}
          onChange={(event) => updateForm({ tagsText: event.target.value })}
          placeholder="preference, project, todo"
        />
        {allTags.length > 0 ? (
          <div className="dshrc-tag-suggest">
            {allTags.slice(0, 8).map((tag) => (
              <button
                type="button"
                key={tag.name}
                className="dshrc-tag-suggest-item"
                onClick={() => toggleTag(form, updateForm, tag.name)}
              >
                + {tag.name}
              </button>
            ))}
          </div>
        ) : null}
      </div>
      <div className="dshrc-row dshrc-row-2">
        <div className="dshrc-field">
          <label className="dshrc-label" htmlFor="dshrc-importance">重要度</label>
          <select
            id="dshrc-importance"
            className="dshrc-select dshrc-select-full"
            value={form.importance}
            onChange={(event) => updateForm({ importance: Number(event.target.value) })}
          >
            <option value={1}>1 · 很低</option>
            <option value={2}>2 · 低</option>
            <option value={3}>3 · 普通</option>
            <option value={4}>4 · 高</option>
            <option value={5}>5 · 核心</option>
          </select>
        </div>
        <div className="dshrc-field">
          <label className="dshrc-label" htmlFor="dshrc-ttl">
            TTL（秒） <span className="dshrc-hint">留空 = 永久</span>
          </label>
          <input
            id="dshrc-ttl"
            className="dshrc-input"
            type="number"
            min="1"
            max={MAX_TTL}
            step="1"
            value={form.ttlSeconds}
            onChange={(event) => updateForm({ ttlSeconds: event.target.value })}
            placeholder="永久保留"
          />
        </div>
      </div>
      <div className="dshrc-ttl-presets">
        {ttlPresets.map((preset) => (
          <button
            type="button"
            key={preset.label}
            className={`dshrc-chip ${ttlValue === preset.value ? 'active' : ''}`}
            onClick={() => updateForm({ ttlSeconds: preset.value })}
          >
            {preset.label}
          </button>
        ))}
      </div>
      <div className="dshrc-form-actions">
        <button type="button" className="dshrc-btn" onClick={onCancel} disabled={saving}>取消</button>
        <button type="submit" className="dshrc-btn dshrc-btn-primary" disabled={saving}>
          {saving ? '保存中…' : isEdit ? '保存修改' : '创建记录'}
        </button>
      </div>
    </form>
  )
}

function DetailPanel({
  entry,
  mode,
  form,
  updateForm,
  onClose,
  onEdit,
  onDelete,
  confirmDelete,
  setConfirmDelete,
  onSave,
  onCancelEdit,
  saving,
  onCopy,
  now,
  fetchedAt,
  namespaces,
  allTags,
}) {
  if (mode === 'create' || mode === 'edit') {
    return (
      <RecordForm
        mode={mode}
        form={form}
        updateForm={updateForm}
        onSave={onSave}
        onCancel={onCancelEdit}
        saving={saving}
        namespaces={namespaces}
        allTags={allTags}
      />
    )
  }
  if (!entry) {
    return (
      <div className="dshrc-detail-inner">
        <div className="dshrc-detail-head">
          <div className="dshrc-detail-heading">
            <div className="dshrc-detail-title">记录不存在</div>
            <div className="dshrc-muted">这条记录可能已被删除或过期，请刷新列表。</div>
          </div>
          <button type="button" className="dshrc-icon-btn" onClick={onClose} aria-label="关闭">
            <Icon name="close" size={16} />
          </button>
        </div>
      </div>
    )
  }
  const ttl = remainingTtl(entry, fetchedAt, now)
  const tags = entry.tags || []
  return (
    <div className="dshrc-detail-inner">
      <div className="dshrc-detail-head">
        <div className="dshrc-detail-heading">
          <div className="dshrc-detail-title">{entry.key}</div>
          <div className="dshrc-detail-sub">
            <span className="dshrc-ns-badge">{entry.namespace}</span>
            <ImportanceDots value={entry.importance} />
          </div>
        </div>
        <button type="button" className="dshrc-icon-btn" onClick={onClose} aria-label="关闭详情">
          <Icon name="close" size={16} />
        </button>
      </div>
      <div className="dshrc-meta-grid">
        <div className="dshrc-meta-item">
          <div className="dshrc-meta-label">namespace</div>
          <div className="dshrc-meta-value dshrc-mono">{entry.namespace}</div>
        </div>
        <div className="dshrc-meta-item">
          <div className="dshrc-meta-label">重要度</div>
          <div className="dshrc-meta-value">{entry.importance} / 5</div>
        </div>
        <div className="dshrc-meta-item">
          <div className="dshrc-meta-label">创建时间</div>
          <div className="dshrc-meta-value" title={formatAbsolute(entry.createdAt)}>{formatAbsolute(entry.createdAt)}</div>
        </div>
        <div className="dshrc-meta-item">
          <div className="dshrc-meta-label">更新时间</div>
          <div className="dshrc-meta-value" title={formatAbsolute(entry.updatedAt)}>{formatAbsolute(entry.updatedAt)}</div>
        </div>
        <div className="dshrc-meta-item">
          <div className="dshrc-meta-label">TTL</div>
          <div className={`dshrc-meta-value ${ttl !== null && ttl <= 86400 ? 'dshrc-warn-text' : ''}`}>
            {ttl === null ? '永久保留' : ttl <= 0 ? '已过期' : `剩余 ${formatTtl(ttl)}`}
          </div>
        </div>
        <div className="dshrc-meta-item">
          <div className="dshrc-meta-label">正文长度</div>
          <div className="dshrc-meta-value">{formatNumber(entry.content.length)} 字</div>
        </div>
      </div>
      {tags.length > 0 ? (
        <div className="dshrc-tags dshrc-detail-tags">
          {tags.map((tag) => <span key={tag} className="dshrc-tag">#{tag}</span>)}
        </div>
      ) : null}
      <div className="dshrc-section-label">正文</div>
      <div className="dshrc-content-box">{entry.content || '（空正文）'}</div>
      <div className="dshrc-detail-actions">
        <button type="button" className="dshrc-btn" onClick={onCopy}>
          <Icon name="copy" size={14} /> 复制正文
        </button>
        <button type="button" className="dshrc-btn dshrc-btn-primary" onClick={onEdit}>
          <Icon name="edit" size={14} /> 编辑
        </button>
        <button type="button" className="dshrc-btn dshrc-btn-danger" onClick={() => setConfirmDelete(true)}>
          <Icon name="trash" size={14} /> 删除
        </button>
      </div>
      {confirmDelete ? (
        <div className="dshrc-confirm">
          <div className="dshrc-confirm-text">
            <Icon name="alert" size={15} /> 确定删除这条记录？此操作不可撤销。
          </div>
          <div className="dshrc-confirm-actions">
            <button type="button" className="dshrc-btn" onClick={() => setConfirmDelete(false)} disabled={saving}>取消</button>
            <button type="button" className="dshrc-btn dshrc-btn-danger-solid" onClick={onDelete} disabled={saving}>
              {saving ? '删除中…' : '确认删除'}
            </button>
          </div>
        </div>
      ) : null}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* states                                                              */
/* ------------------------------------------------------------------ */

function LoadingState() {
  return (
    <div className="dshrc-empty">
      <div className="dshrc-spinner" />
      <div className="dshrc-empty-title">正在读取 Redis 记录…</div>
      <div className="dshrc-empty-text">连接 redis-context 使用的数据库</div>
    </div>
  )
}

function ErrorState({ message, onRetry }) {
  return (
    <div className="dshrc-empty dshrc-empty-error">
      <div className="dshrc-empty-icon"><Icon name="alert" size={22} /></div>
      <div className="dshrc-empty-title">读取失败</div>
      <div className="dshrc-empty-text">{message}</div>
      <button type="button" className="dshrc-btn dshrc-btn-primary" onClick={onRetry}>
        <Icon name="refresh" size={14} /> 重试
      </button>
    </div>
  )
}

function EmptyState({ hasAny, hasFilters, onReset, onCreate }) {
  if (hasAny && hasFilters) {
    return (
      <div className="dshrc-empty">
        <div className="dshrc-empty-icon"><Icon name="search" size={22} /></div>
        <div className="dshrc-empty-title">没有匹配的记录</div>
        <div className="dshrc-empty-text">换个关键词，或清除当前筛选条件。</div>
        <button type="button" className="dshrc-btn" onClick={onReset}>清除筛选</button>
      </div>
    )
  }
  return (
    <div className="dshrc-empty">
      <div className="dshrc-empty-icon"><Icon name="database" size={22} /></div>
      <div className="dshrc-empty-title">还没有 Redis 上下文记录</div>
      <div className="dshrc-empty-text">新建一条记录，或让 Agent 调用 context_set 写入。</div>
      <button type="button" className="dshrc-btn dshrc-btn-primary" onClick={onCreate}>
        <Icon name="plus" size={14} /> 新建第一条记录
      </button>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* main panel                                                          */
/* ------------------------------------------------------------------ */

function MainPanel() {
  const [data, setData] = React.useState(null)
  const [loading, setLoading] = React.useState(true)
  const [refreshing, setRefreshing] = React.useState(false)
  const [error, setError] = React.useState('')
  const [query, setQuery] = React.useState('')
  const [namespaceFilter, setNamespaceFilter] = React.useState(ALL)
  const [tagFilter, setTagFilter] = React.useState(ALL)
  const [sort, setSort] = React.useState('updated_desc')
  const [selected, setSelected] = React.useState(null)
  const [mode, setMode] = React.useState('view')
  const [form, setForm] = React.useState(null)
  const [saving, setSaving] = React.useState(false)
  const [confirmDelete, setConfirmDelete] = React.useState(false)
  const [toast, setToast] = React.useState(null)
  const [autoRefresh, setAutoRefresh] = React.useState(true)
  const [now, setNow] = React.useState(() => Date.now())

  const load = React.useCallback(async (silent = false) => {
    if (silent) setRefreshing(true)
    else setLoading(true)
    try {
      const payload = await post('/overview', {})
      if (!payload.ok) throw new Error(payload.error?.message || '加载 Redis 记录失败')
      setData(payload.value)
      setError('')
    } catch (err) {
      setError(err?.message || String(err))
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [])

  React.useEffect(() => {
    load()
  }, [load])

  React.useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 15000)
    return () => clearInterval(timer)
  }, [])

  React.useEffect(() => {
    const onVisible = () => {
      if (!document.hidden) load(true)
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => document.removeEventListener('visibilitychange', onVisible)
  }, [load])

  React.useEffect(() => {
    if (!autoRefresh) return undefined
    const timer = setInterval(() => {
      if (!document.hidden && !saving && mode !== 'edit' && mode !== 'create') load(true)
    }, 30000)
    return () => clearInterval(timer)
  }, [autoRefresh, saving, mode, load])

  React.useEffect(() => {
    if (!toast) return undefined
    const timer = setTimeout(() => setToast(null), 3500)
    return () => clearTimeout(timer)
  }, [toast])

  const entries = data?.entries || []
  const fetchedAt = data?.fetchedAt

  const namespaces = React.useMemo(() => {
    const counts = new Map()
    for (const entry of entries) counts.set(entry.namespace, (counts.get(entry.namespace) || 0) + 1)
    return [...counts.entries()]
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
  }, [entries])

  const allTags = React.useMemo(() => {
    const counts = new Map()
    for (const entry of entries) {
      for (const tag of entry.tags || []) counts.set(tag, (counts.get(tag) || 0) + 1)
    }
    return [...counts.entries()]
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
  }, [entries])

  const filtered = React.useMemo(() => {
    const keyword = query.trim().toLowerCase()
    const list = entries.filter((entry) => {
      if (namespaceFilter !== ALL && entry.namespace !== namespaceFilter) return false
      if (tagFilter !== ALL && !(entry.tags || []).includes(tagFilter)) return false
      if (!keyword) return true
      return (
        String(entry.key || '').toLowerCase().includes(keyword) ||
        String(entry.content || '').toLowerCase().includes(keyword) ||
        String(entry.namespace || '').toLowerCase().includes(keyword) ||
        (entry.tags || []).some((tag) => String(tag).toLowerCase().includes(keyword))
      )
    })
    list.sort((a, b) => {
      if (sort === 'importance_desc') {
        return Number(b.importance) - Number(a.importance) || compareText(b.updatedAt, a.updatedAt) || compareText(a.key, b.key)
      }
      if (sort === 'created_desc') {
        return compareText(b.createdAt, a.createdAt) || compareText(a.key, b.key)
      }
      if (sort === 'key_asc') {
        return compareText(a.key, b.key) || compareText(a.namespace, b.namespace)
      }
      if (sort === 'namespace_asc') {
        return compareText(a.namespace, b.namespace) || compareText(a.key, b.key)
      }
      return compareText(b.updatedAt, a.updatedAt) || compareText(a.key, b.key)
    })
    return list
  }, [entries, namespaceFilter, tagFilter, query, sort])

  const stats = React.useMemo(() => {
    const tagSet = new Set()
    let ttlCount = 0
    let expiringSoon = 0
    let latest = null
    for (const entry of entries) {
      for (const tag of entry.tags || []) tagSet.add(tag)
      const ttl = remainingTtl(entry, fetchedAt, now)
      if (ttl !== null) {
        ttlCount += 1
        if (ttl <= 86400) expiringSoon += 1
      }
      if (entry.updatedAt && (!latest || entry.updatedAt > latest)) latest = entry.updatedAt
    }
    return {
      total: data?.total ?? entries.length,
      namespaceCount: namespaces.length,
      tagCount: tagSet.size,
      ttlCount,
      expiringSoon,
      latest,
    }
  }, [entries, namespaces.length, data, fetchedAt, now])

  const selectedEntry = selected
    ? entries.find((entry) => entry.namespace === selected.namespace && entry.key === selected.key) || null
    : null
  const detailOpen = Boolean(selected) || mode === 'create'
  const hasFilters = Boolean(query.trim()) || namespaceFilter !== ALL || tagFilter !== ALL
  const connected = Boolean(data) && !error

  function openEntry(entry) {
    setSelected({ namespace: entry.namespace, key: entry.key })
    setMode('view')
    setForm(null)
    setConfirmDelete(false)
  }

  function startEdit(entry) {
    const ttl = remainingTtl(entry, fetchedAt, now)
    setSelected({ namespace: entry.namespace, key: entry.key })
    setMode('edit')
    setConfirmDelete(false)
    setForm({
      originalNamespace: entry.namespace,
      originalKey: entry.key,
      namespace: entry.namespace,
      key: entry.key,
      content: entry.content || '',
      tagsText: (entry.tags || []).join(', '),
      importance: Number(entry.importance) || 3,
      ttlSeconds: ttl !== null && ttl > 0 ? String(ttl) : '',
    })
  }

  function startCreate() {
    setSelected(null)
    setMode('create')
    setConfirmDelete(false)
    setForm({
      namespace: namespaceFilter !== ALL ? namespaceFilter : data?.redis?.defaultNamespace || 'global',
      key: '',
      content: '',
      tagsText: tagFilter !== ALL ? tagFilter : '',
      importance: 3,
      ttlSeconds: '',
    })
  }

  function closeDetail() {
    setSelected(null)
    setMode('view')
    setForm(null)
    setConfirmDelete(false)
  }

  function cancelEdit() {
    if (mode === 'create') {
      closeDetail()
      return
    }
    setMode('view')
    setForm(null)
    setConfirmDelete(false)
  }

  function updateForm(patch) {
    setForm((previous) => (previous ? { ...previous, ...patch } : previous))
  }

  function resetFilters() {
    setQuery('')
    setNamespaceFilter(ALL)
    setTagFilter(ALL)
    setSort('updated_desc')
  }

  function handleDeleteFromCard(entry) {
    setSelected({ namespace: entry.namespace, key: entry.key })
    setMode('view')
    setForm(null)
    setConfirmDelete(true)
  }

  async function handleSave(event) {
    event?.preventDefault?.()
    if (!form || saving) return
    const namespace = String(form.namespace || '').trim()
    const key = String(form.key || '').trim()
    const content = String(form.content || '')
    if (!namespace) {
      setToast({ type: 'error', message: 'namespace 不能为空' })
      return
    }
    if (!key) {
      setToast({ type: 'error', message: 'key 不能为空' })
      return
    }
    if (!content.trim()) {
      setToast({ type: 'error', message: '正文不能为空' })
      return
    }
    const ttlRaw = String(form.ttlSeconds ?? '').trim()
    let ttlSeconds = null
    if (ttlRaw !== '') {
      const parsed = Number(ttlRaw)
      if (!Number.isInteger(parsed) || parsed < 1 || parsed > MAX_TTL) {
        setToast({ type: 'error', message: `TTL 必须是 1 到 ${MAX_TTL} 之间的整数秒` })
        return
      }
      ttlSeconds = parsed
    }
    const body = {
      namespace,
      key,
      content,
      tags: splitTags(form.tagsText),
      importance: Number(form.importance) || 3,
      ttlSeconds,
    }
    if (mode === 'edit') {
      body.originalNamespace = form.originalNamespace
      body.originalKey = form.originalKey
    }
    setSaving(true)
    try {
      const payload = await post('/save', body)
      if (!payload.ok) throw new Error(payload.error?.message || '保存失败')
      const saved = payload.value.entry
      setSelected({ namespace: saved.namespace, key: saved.key })
      setMode('view')
      setForm(null)
      setConfirmDelete(false)
      setToast({ type: 'success', message: payload.value.created ? '已新建记录' : '已保存修改' })
      await load(true)
    } catch (err) {
      setToast({ type: 'error', message: err?.message || '保存失败' })
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete() {
    if (!selected || saving) return
    setSaving(true)
    try {
      const payload = await post('/delete', { namespace: selected.namespace, key: selected.key })
      if (!payload.ok) throw new Error(payload.error?.message || '删除失败')
      setToast({ type: 'success', message: payload.value.deleted ? '已删除记录' : '记录已不存在' })
      closeDetail()
      await load(true)
    } catch (err) {
      setToast({ type: 'error', message: err?.message || '删除失败' })
    } finally {
      setSaving(false)
    }
  }

  async function handleCopy(entry) {
    try {
      await navigator.clipboard.writeText(entry.content || '')
      setToast({ type: 'success', message: '已复制正文' })
    } catch {
      setToast({ type: 'error', message: '复制失败，请手动选择文本' })
    }
  }

  function handleExport() {
    const payload = {
      exportedAt: new Date().toISOString(),
      redis: data?.redis || null,
      total: filtered.length,
      entries: filtered,
    }
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `redis-context-${new Date().toISOString().slice(0, 10)}.json`
    document.body.appendChild(link)
    link.click()
    link.remove()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
    setToast({ type: 'success', message: `已导出 ${filtered.length} 条记录` })
  }

  return (
    <div className="dshrc-root">
      <div className="dshrc-shell">
        <header className="dshrc-header">
          <div className="dshrc-title-wrap">
            <div className="dshrc-logo"><Icon name="database" size={22} /></div>
            <div className="dshrc-title-block">
              <div className="dshrc-title">Redis 记忆</div>
              <div className="dshrc-subtitle">
                <span>跨会话上下文记录</span>
                <span className="dshrc-sep">·</span>
                <span className="dshrc-mono">{data?.redis?.prefix || 'dshctx'}:*</span>
                <ConnectionPill error={error} loading={loading && !data} redis={data?.redis} />
              </div>
            </div>
          </div>
          <div className="dshrc-actions">
            <label className="dshrc-auto" title="每 30 秒自动刷新">
              <input
                type="checkbox"
                checked={autoRefresh}
                onChange={(event) => setAutoRefresh(event.target.checked)}
              />
              <span>自动刷新</span>
            </label>
            <button type="button" className="dshrc-btn" onClick={() => load(true)} disabled={refreshing || loading} title="刷新列表">
              <Icon name="refresh" size={14} className={refreshing ? 'dshrc-spin' : ''} /> 刷新
            </button>
            <button type="button" className="dshrc-btn" onClick={handleExport} disabled={entries.length === 0} title="导出当前筛选结果">
              <Icon name="download" size={14} /> 导出
            </button>
            <button type="button" className="dshrc-btn dshrc-btn-primary" onClick={startCreate}>
              <Icon name="plus" size={14} /> 新建记录
            </button>
          </div>
        </header>

        {error && data ? (
          <div className="dshrc-banner dshrc-banner-error">
            <Icon name="alert" size={15} />
            <span>刷新失败：{error}</span>
            <button type="button" className="dshrc-link-btn" onClick={() => load(true)}>重试</button>
          </div>
        ) : null}

        <div className="dshrc-stats">
          <StatCard
            icon="database"
            label="记录总数"
            value={formatNumber(stats.total)}
            sub={data?.truncated ? `当前载入前 ${entries.length} 条` : '全部 namespace'}
          />
          <StatCard
            icon="layers"
            label="分区"
            value={formatNumber(stats.namespaceCount)}
            sub={namespaces.slice(0, 2).map((item) => item.name).join('、') || '暂无分区'}
          />
          <StatCard
            icon="tag"
            label="标签"
            value={formatNumber(stats.tagCount)}
            sub={allTags.slice(0, 3).map((item) => `#${item.name}`).join(' ') || '暂无标签'}
          />
          <StatCard
            icon="clock"
            label="带 TTL"
            value={formatNumber(stats.ttlCount)}
            sub={stats.expiringSoon > 0 ? `${stats.expiringSoon} 条 24 小时内过期` : '暂无即将过期'}
            tone={stats.expiringSoon > 0 ? 'warn' : ''}
          />
        </div>

        <div className="dshrc-toolbar">
          <div className="dshrc-search">
            <Icon name="search" size={15} />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="搜索 key、正文、标签或 namespace…"
              aria-label="搜索记录"
            />
            {query ? (
              <button type="button" className="dshrc-clear" onClick={() => setQuery('')} aria-label="清空搜索">
                <Icon name="close" size={13} />
              </button>
            ) : null}
          </div>
          <select
            className="dshrc-select"
            value={tagFilter}
            onChange={(event) => setTagFilter(event.target.value)}
            aria-label="按标签筛选"
          >
            <option value={ALL}>全部标签</option>
            {allTags.map((item) => <option key={item.name} value={item.name}>#{item.name} ({item.count})</option>)}
          </select>
          <select
            className="dshrc-select"
            value={sort}
            onChange={(event) => setSort(event.target.value)}
            aria-label="排序方式"
          >
            <option value="updated_desc">最近更新</option>
            <option value="importance_desc">重要度优先</option>
            <option value="created_desc">最近创建</option>
            <option value="key_asc">Key A → Z</option>
            <option value="namespace_asc">按分区</option>
          </select>
          {hasFilters ? (
            <button type="button" className="dshrc-btn dshrc-btn-ghost" onClick={resetFilters}>清除筛选</button>
          ) : null}
        </div>

        <div className="dshrc-nsbar">
          <button
            type="button"
            className={`dshrc-chip ${namespaceFilter === ALL ? 'active' : ''}`}
            onClick={() => setNamespaceFilter(ALL)}
          >
            全部 <span className="dshrc-chip-count">{entries.length}</span>
          </button>
          {namespaces.map((item) => (
            <button
              type="button"
              key={item.name}
              className={`dshrc-chip ${namespaceFilter === item.name ? 'active' : ''}`}
              onClick={() => setNamespaceFilter(item.name)}
            >
              {item.name} <span className="dshrc-chip-count">{item.count}</span>
            </button>
          ))}
          <span className="dshrc-result-count">
            显示 {filtered.length} / {entries.length} 条
            {stats.latest ? ` · 最近更新 ${formatRelative(stats.latest, now)}` : ''}
          </span>
        </div>

        <div className={`dshrc-content ${detailOpen ? 'has-detail' : ''}`}>
          <div className="dshrc-list">
            {loading && !data ? (
              <LoadingState />
            ) : error && !data ? (
              <ErrorState message={error} onRetry={() => load()} />
            ) : filtered.length === 0 ? (
              <EmptyState
                hasAny={entries.length > 0}
                hasFilters={hasFilters}
                onReset={resetFilters}
                onCreate={startCreate}
              />
            ) : (
              filtered.map((entry) => (
                <RecordCard
                  key={`${entry.namespace}\u0000${entry.key}`}
                  entry={entry}
                  active={Boolean(selected && selected.namespace === entry.namespace && selected.key === entry.key)}
                  now={now}
                  fetchedAt={fetchedAt}
                  onOpen={openEntry}
                  onEdit={startEdit}
                  onDelete={handleDeleteFromCard}
                />
              ))
            )}
            {data?.truncated ? (
              <div className="dshrc-note">记录超过 {entries.length} 条，当前仅显示前 {entries.length} 条。</div>
            ) : null}
          </div>

          {detailOpen ? (
            <>
              <div className="dshrc-detail-backdrop" onClick={closeDetail} />
              <aside className="dshrc-detail" aria-label="记录详情">
                <DetailPanel
                  entry={selectedEntry}
                  mode={mode}
                  form={form}
                  updateForm={updateForm}
                  onClose={closeDetail}
                  onEdit={() => selectedEntry && startEdit(selectedEntry)}
                  onDelete={handleDelete}
                  confirmDelete={confirmDelete}
                  setConfirmDelete={setConfirmDelete}
                  onSave={handleSave}
                  onCancelEdit={cancelEdit}
                  saving={saving}
                  onCopy={() => selectedEntry && handleCopy(selectedEntry)}
                  now={now}
                  fetchedAt={fetchedAt}
                  namespaces={namespaces}
                  allTags={allTags}
                />
              </aside>
            </>
          ) : null}
        </div>
      </div>

      {toast ? (
        <div className={`dshrc-toast ${toast.type || 'info'}`} role="status">
          <Icon name={toast.type === 'error' ? 'alert' : 'check'} size={15} />
          <span>{toast.message}</span>
        </div>
      ) : null}
    </div>
  )
}

function SidebarIcon({ size = 16, active }) {
  return (
    <span className={`dshrc-sidebar-icon ${active ? 'active' : ''}`}>
      <Icon name="database" size={size} />
    </span>
  )
}

/* ------------------------------------------------------------------ */
/* styles                                                              */
/* ------------------------------------------------------------------ */

const CSS_TEXT = `
.dshrc-root {
  height: 100%;
  box-sizing: border-box;
  overflow-y: auto;
  padding: 16px 18px 32px;
  background: var(--dsw-alias-bg-base, transparent);
  color: var(--dsw-alias-label-primary, #111827);
  font-size: 13px;
  --dshrc-card: var(--dsw-alias-bg-layer-1, #ffffff);
  --dshrc-subtle: var(--dsw-alias-bg-layer-2, #f5f6f8);
  --dshrc-border: var(--dsw-alias-border-l2, #e5e7eb);
  --dshrc-border-soft: var(--dsw-alias-border-l3, #edf0f4);
  --dshrc-primary: var(--dsw-alias-label-primary, #111827);
  --dshrc-secondary: var(--dsw-alias-label-secondary, #4b5563);
  --dshrc-tertiary: var(--dsw-alias-label-tertiary, #8b93a1);
  --dshrc-brand: var(--dsw-alias-brand-primary, #4d6bfe);
  --dshrc-brand-text: var(--dsw-alias-brand-text, var(--dshrc-primary));
  --dshrc-success: var(--dsw-alias-state-success-primary, #16a34a);
  --dshrc-warn: var(--dsw-alias-state-warn-primary, #d97706);
  --dshrc-error: var(--dsw-alias-state-error-primary, #dc2626);
}
.dshrc-root *, .dshrc-root *::before, .dshrc-root *::after { box-sizing: border-box; }
.dshrc-shell { max-width: 1320px; margin: 0 auto; display: flex; flex-direction: column; gap: 13px; }
.dshrc-header { display: flex; flex-wrap: wrap; align-items: flex-start; justify-content: space-between; gap: 12px; }
.dshrc-title-wrap { display: flex; align-items: center; gap: 10px; min-width: 0; }
.dshrc-logo { width: 42px; height: 42px; border-radius: 13px; display: flex; align-items: center; justify-content: center; flex: none; color: var(--dshrc-brand); background: color-mix(in srgb, var(--dshrc-brand) 14%, transparent); }
.dshrc-title-block { min-width: 0; }
.dshrc-title { font-size: 21px; line-height: 1.25; font-weight: 680; letter-spacing: -0.01em; }
.dshrc-subtitle { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; margin-top: 3px; color: var(--dshrc-tertiary); font-size: 11.5px; line-height: 1.5; }
.dshrc-sep { opacity: .45; }
.dshrc-mono { font-family: var(--ds-font-family-code, ui-monospace, SFMono-Regular, Menlo, Consolas, monospace); }
.dshrc-actions { display: flex; flex-wrap: wrap; align-items: center; gap: 7px; }
.dshrc-auto { display: inline-flex; align-items: center; gap: 5px; color: var(--dshrc-tertiary); font-size: 11.5px; cursor: pointer; user-select: none; }
.dshrc-auto input { accent-color: var(--dshrc-brand); margin: 0; }
.dshrc-btn { display: inline-flex; align-items: center; justify-content: center; gap: 5px; border: 1px solid var(--dshrc-border); border-radius: 8px; background: var(--dshrc-card); color: var(--dshrc-primary); padding: 7px 11px; font: inherit; font-size: 12.5px; line-height: 1.25; cursor: pointer; transition: background .15s, border-color .15s, color .15s; white-space: nowrap; }
.dshrc-btn:hover:not(:disabled) { background: var(--dsw-alias-interactive-bg-hover, rgba(0,0,0,.05)); }
.dshrc-btn:disabled { opacity: .45; cursor: not-allowed; }
.dshrc-btn-primary { background: var(--dsw-alias-button-primary-fill, var(--dshrc-brand)); border-color: transparent; color: var(--dsw-alias-label-on-color, #ffffff); font-weight: 600; }
.dshrc-btn-primary:hover:not(:disabled) { background: var(--dsw-alias-button-primary-hover, var(--dshrc-brand)); }
.dshrc-btn-ghost { border-color: transparent; background: transparent; color: var(--dshrc-secondary); }
.dshrc-btn-danger { color: var(--dshrc-error); }
.dshrc-btn-danger:hover:not(:disabled) { background: var(--dsw-alias-interactive-bg-hover-danger, rgba(220,38,38,.08)); }
.dshrc-btn-danger-solid { background: var(--dshrc-error); border-color: transparent; color: #ffffff; font-weight: 600; }
.dshrc-btn-danger-solid:hover:not(:disabled) { background: var(--dshrc-error); opacity: .9; }
.dshrc-icon { flex: none; display: block; }
.dshrc-spin { animation: dshrc-spin .8s linear infinite; }
@keyframes dshrc-spin { to { transform: rotate(360deg); } }
.dshrc-conn { display: inline-flex; align-items: center; gap: 5px; max-width: 100%; padding: 2px 8px; border: 1px solid var(--dshrc-border); border-radius: 999px; background: var(--dshrc-card); color: var(--dshrc-secondary); font-size: 11px; line-height: 1.6; }
.dshrc-dot { width: 7px; height: 7px; border-radius: 50%; background: var(--dshrc-tertiary); flex: none; }
.dshrc-dot.on { background: var(--dshrc-success); box-shadow: 0 0 0 2px color-mix(in srgb, var(--dshrc-success) 18%, transparent); }
.dshrc-dot.off { background: var(--dshrc-error); box-shadow: 0 0 0 2px color-mix(in srgb, var(--dshrc-error) 18%, transparent); }
.dshrc-dot.loading { background: var(--dshrc-warn); }
.dshrc-conn-url { color: var(--dshrc-tertiary); max-width: 170px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.dshrc-banner { display: flex; align-items: center; gap: 7px; padding: 8px 10px; border-radius: 9px; font-size: 12px; }
.dshrc-banner-error { color: var(--dshrc-error); background: color-mix(in srgb, var(--dshrc-error) 9%, var(--dshrc-card)); border: 1px solid color-mix(in srgb, var(--dshrc-error) 22%, transparent); }
.dshrc-link-btn { margin-left: auto; border: none; background: transparent; color: inherit; text-decoration: underline; cursor: pointer; font: inherit; padding: 0; }
.dshrc-stats { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 10px; }
.dshrc-stat { min-width: 0; display: flex; flex-direction: column; gap: 3px; padding: 11px 13px; border: 1px solid var(--dshrc-border); border-radius: 12px; background: var(--dshrc-card); }
.dshrc-stat-warn { border-color: color-mix(in srgb, var(--dshrc-warn) 30%, var(--dshrc-border)); }
.dshrc-stat-label { display: flex; align-items: center; gap: 5px; color: var(--dshrc-tertiary); font-size: 11.5px; }
.dshrc-stat-value { font-size: 22px; line-height: 1.15; font-weight: 680; font-variant-numeric: tabular-nums; }
.dshrc-stat-sub { color: var(--dshrc-tertiary); font-size: 11px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.dshrc-stat-warn .dshrc-stat-sub { color: var(--dshrc-warn); }
.dshrc-toolbar { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; padding: 9px; border: 1px solid var(--dshrc-border); border-radius: 12px; background: var(--dshrc-card); }
.dshrc-search { flex: 1 1 230px; min-width: 170px; display: flex; align-items: center; gap: 6px; padding: 0 9px; border: 1px solid var(--dshrc-border); border-radius: 8px; background: var(--dshrc-subtle); color: var(--dshrc-tertiary); }
.dshrc-search:focus-within { border-color: var(--dsw-alias-state-business-primary, var(--dshrc-brand)); box-shadow: 0 0 0 2px color-mix(in srgb, var(--dshrc-brand) 15%, transparent); }
.dshrc-search input { flex: 1; min-width: 0; width: 100%; border: none; outline: none; background: transparent; color: var(--dshrc-primary); padding: 7px 0; font: inherit; font-size: 12.5px; }
.dshrc-search input::placeholder { color: var(--dshrc-tertiary); }
.dshrc-clear { display: inline-flex; align-items: center; justify-content: center; width: 22px; height: 22px; border: none; border-radius: 6px; background: transparent; color: var(--dshrc-tertiary); cursor: pointer; padding: 0; }
.dshrc-clear:hover { background: var(--dsw-alias-interactive-bg-hover, rgba(0,0,0,.05)); color: var(--dshrc-primary); }
.dshrc-select { border: 1px solid var(--dshrc-border); border-radius: 8px; background: var(--dshrc-subtle); color: var(--dshrc-primary); padding: 7px 9px; font: inherit; font-size: 12px; outline: none; max-width: 100%; }
.dshrc-select:focus { border-color: var(--dsw-alias-state-business-primary, var(--dshrc-brand)); }
.dshrc-select-full { width: 100%; }
.dshrc-nsbar { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
.dshrc-chip { display: inline-flex; align-items: center; gap: 5px; border: 1px solid var(--dshrc-border); border-radius: 999px; background: var(--dshrc-card); color: var(--dshrc-secondary); padding: 4px 9px; font: inherit; font-size: 11.5px; line-height: 1.45; cursor: pointer; transition: background .15s, border-color .15s, color .15s; }
.dshrc-chip:hover { background: var(--dsw-alias-interactive-bg-hover, rgba(0,0,0,.05)); }
.dshrc-chip.active { color: var(--dshrc-brand-text); background: color-mix(in srgb, var(--dshrc-brand) 13%, var(--dshrc-card)); border-color: color-mix(in srgb, var(--dshrc-brand) 45%, transparent); font-weight: 600; }
.dshrc-chip-count { opacity: .65; font-variant-numeric: tabular-nums; }
.dshrc-result-count { margin-left: auto; color: var(--dshrc-tertiary); font-size: 11.5px; white-space: nowrap; }
.dshrc-content { display: grid; grid-template-columns: minmax(0, 1fr); gap: 12px; align-items: start; }
.dshrc-list { min-width: 0; display: flex; flex-direction: column; gap: 9px; }
.dshrc-card { position: relative; padding: 12px 14px; border: 1px solid var(--dshrc-border); border-radius: 12px; background: var(--dshrc-card); cursor: pointer; outline: none; transition: border-color .15s, background .15s, box-shadow .15s; }
.dshrc-card:hover { border-color: color-mix(in srgb, var(--dshrc-brand) 35%, var(--dshrc-border)); background: var(--dsw-alias-card-fill-hover, var(--dshrc-card)); }
.dshrc-card:focus-visible { box-shadow: 0 0 0 2px color-mix(in srgb, var(--dshrc-brand) 30%, transparent); }
.dshrc-card.active { border-color: color-mix(in srgb, var(--dshrc-brand) 60%, transparent); box-shadow: 0 0 0 2px color-mix(in srgb, var(--dshrc-brand) 14%, transparent); }
.dshrc-card-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 9px; }
.dshrc-key { min-width: 0; font-family: var(--ds-font-family-code, ui-monospace, SFMono-Regular, Menlo, Consolas, monospace); font-size: 13.5px; font-weight: 650; line-height: 1.45; overflow-wrap: anywhere; }
.dshrc-imp { display: inline-flex; align-items: center; gap: 2.5px; flex: none; padding-top: 4px; color: var(--dshrc-brand); }
.dshrc-imp.high { color: var(--dshrc-warn); }
.dshrc-imp.low { color: var(--dshrc-tertiary); }
.dshrc-imp-dot { width: 5px; height: 5px; border-radius: 50%; background: currentColor; opacity: .22; }
.dshrc-imp-dot.on { opacity: 1; }
.dshrc-card-meta { display: flex; flex-wrap: wrap; align-items: center; gap: 7px; margin-top: 7px; color: var(--dshrc-tertiary); font-size: 11px; }
.dshrc-ns-badge { display: inline-block; max-width: 190px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; padding: 1px 7px; border: 1px solid color-mix(in srgb, var(--dshrc-brand) 20%, transparent); border-radius: 999px; background: color-mix(in srgb, var(--dshrc-brand) 11%, transparent); color: var(--dshrc-brand-text); font-size: 11px; line-height: 1.6; }
.dshrc-ttl { display: inline-flex; align-items: center; gap: 3px; }
.dshrc-ttl.warn { color: var(--dshrc-warn); font-weight: 600; }
.dshrc-meta-char { opacity: .8; }
.dshrc-card-content { margin-top: 7px; color: var(--dshrc-secondary); font-size: 12.5px; line-height: 1.6; white-space: pre-wrap; overflow-wrap: anywhere; display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; }
.dshrc-tags { display: flex; flex-wrap: wrap; gap: 5px; margin-top: 8px; }
.dshrc-tag { max-width: 170px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; padding: 1px 6px; border: 1px solid var(--dshrc-border-soft); border-radius: 6px; background: var(--dshrc-subtle); color: var(--dshrc-secondary); font-size: 11px; line-height: 1.55; }
.dshrc-tag-more { color: var(--dshrc-tertiary); }
.dshrc-card-foot { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-top: 9px; }
.dshrc-card-time { display: inline-flex; align-items: center; gap: 4px; color: var(--dshrc-tertiary); font-size: 11px; }
.dshrc-card-actions { display: inline-flex; align-items: center; gap: 2px; }
.dshrc-icon-btn { display: inline-flex; align-items: center; justify-content: center; width: 28px; height: 28px; padding: 0; border: none; border-radius: 7px; background: transparent; color: var(--dshrc-tertiary); cursor: pointer; }
.dshrc-icon-btn:hover { background: var(--dsw-alias-interactive-bg-hover, rgba(0,0,0,.05)); color: var(--dshrc-primary); }
.dshrc-icon-btn.danger:hover { background: var(--dsw-alias-interactive-bg-hover-danger, rgba(220,38,38,.08)); color: var(--dshrc-error); }
.dshrc-empty { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 7px; min-height: 260px; padding: 34px 20px; border: 1px dashed var(--dshrc-border); border-radius: 12px; background: var(--dshrc-card); text-align: center; }
.dshrc-empty-error { border-style: solid; border-color: color-mix(in srgb, var(--dshrc-error) 25%, var(--dshrc-border)); }
.dshrc-empty-icon { display: flex; align-items: center; justify-content: center; width: 42px; height: 42px; border-radius: 12px; background: var(--dshrc-subtle); color: var(--dshrc-tertiary); }
.dshrc-empty-error .dshrc-empty-icon { color: var(--dshrc-error); background: color-mix(in srgb, var(--dshrc-error) 10%, transparent); }
.dshrc-empty-title { font-size: 14px; font-weight: 650; }
.dshrc-empty-text { max-width: 480px; color: var(--dshrc-secondary); font-size: 12px; line-height: 1.65; overflow-wrap: anywhere; }
.dshrc-empty .dshrc-btn { margin-top: 6px; }
.dshrc-spinner { width: 24px; height: 24px; border: 2px solid color-mix(in srgb, var(--dshrc-brand) 20%, transparent); border-top-color: var(--dshrc-brand); border-radius: 50%; animation: dshrc-spin .8s linear infinite; }
.dshrc-note { padding: 8px 10px; border-radius: 8px; background: var(--dshrc-subtle); color: var(--dshrc-tertiary); font-size: 11.5px; text-align: center; }
.dshrc-detail-backdrop { display: none; }
.dshrc-detail { min-width: 0; padding: 14px; border: 1px solid var(--dshrc-border); border-radius: 12px; background: var(--dshrc-card); }
.dshrc-detail-inner { min-width: 0; }
.dshrc-detail-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 8px; margin-bottom: 10px; }
.dshrc-detail-heading { min-width: 0; }
.dshrc-detail-title { font-size: 15px; font-weight: 680; line-height: 1.4; overflow-wrap: anywhere; }
.dshrc-detail-sub { display: flex; flex-wrap: wrap; align-items: center; gap: 7px; margin-top: 5px; }
.dshrc-muted { margin-top: 3px; color: var(--dshrc-tertiary); font-size: 11.5px; line-height: 1.55; }
.dshrc-meta-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 7px 8px; margin: 9px 0; }
.dshrc-meta-item { min-width: 0; padding: 7px 8px; border-radius: 8px; background: var(--dshrc-subtle); }
.dshrc-meta-label { margin-bottom: 2px; color: var(--dshrc-tertiary); font-size: 10.5px; }
.dshrc-meta-value { color: var(--dshrc-primary); font-size: 11.5px; line-height: 1.5; overflow-wrap: anywhere; }
.dshrc-warn-text { color: var(--dshrc-warn); font-weight: 600; }
.dshrc-detail-tags { margin-bottom: 8px; }
.dshrc-section-label { margin: 9px 0 5px; color: var(--dshrc-secondary); font-size: 11.5px; font-weight: 600; }
.dshrc-content-box { max-height: 390px; overflow-y: auto; padding: 10px 11px; border: 1px solid var(--dshrc-border-soft); border-radius: 10px; background: var(--dshrc-subtle); color: var(--dshrc-primary); font-size: 12.5px; line-height: 1.68; white-space: pre-wrap; overflow-wrap: anywhere; }
.dshrc-detail-actions { display: flex; flex-wrap: wrap; gap: 7px; margin-top: 12px; }
.dshrc-confirm { margin-top: 10px; padding: 10px; border: 1px solid color-mix(in srgb, var(--dshrc-error) 28%, transparent); border-radius: 9px; background: color-mix(in srgb, var(--dshrc-error) 7%, var(--dshrc-card)); }
.dshrc-confirm-text { display: flex; align-items: center; gap: 6px; color: var(--dshrc-error); font-size: 12px; line-height: 1.5; }
.dshrc-confirm-actions { display: flex; justify-content: flex-end; gap: 7px; margin-top: 9px; }
.dshrc-form { min-width: 0; }
.dshrc-field { display: flex; flex-direction: column; gap: 4px; min-width: 0; margin-bottom: 10px; }
.dshrc-label { display: flex; align-items: center; justify-content: space-between; gap: 8px; color: var(--dshrc-secondary); font-size: 11.5px; font-weight: 550; }
.dshrc-hint { color: var(--dshrc-tertiary); font-weight: 400; font-size: 10.5px; }
.dshrc-input, .dshrc-textarea { width: 100%; min-width: 0; padding: 8px 9px; border: 1px solid var(--dshrc-border); border-radius: 8px; background: var(--dshrc-card); color: var(--dshrc-primary); font: inherit; font-size: 12.5px; outline: none; }
.dshrc-input:focus, .dshrc-textarea:focus { border-color: var(--dsw-alias-state-business-primary, var(--dshrc-brand)); box-shadow: 0 0 0 2px color-mix(in srgb, var(--dshrc-brand) 15%, transparent); }
.dshrc-textarea { min-height: 190px; resize: vertical; line-height: 1.6; white-space: pre-wrap; }
.dshrc-row { display: flex; flex-wrap: wrap; align-items: flex-end; gap: 8px; }
.dshrc-row-2 > .dshrc-field { flex: 1 1 140px; }
.dshrc-tag-suggest { display: flex; flex-wrap: wrap; gap: 5px; margin-top: 5px; }
.dshrc-tag-suggest-item { border: 1px dashed var(--dshrc-border); border-radius: 6px; background: transparent; color: var(--dshrc-tertiary); padding: 2px 6px; font: inherit; font-size: 10.5px; cursor: pointer; }
.dshrc-tag-suggest-item:hover { color: var(--dshrc-brand-text); border-color: color-mix(in srgb, var(--dshrc-brand) 45%, transparent); background: color-mix(in srgb, var(--dshrc-brand) 8%, transparent); }
.dshrc-ttl-presets { display: flex; flex-wrap: wrap; gap: 5px; margin: -1px 0 12px; }
.dshrc-form-actions { display: flex; justify-content: flex-end; gap: 7px; padding-top: 2px; }
.dshrc-toast { position: fixed; left: 50%; bottom: 22px; transform: translateX(-50%); z-index: 120; display: flex; align-items: center; gap: 7px; max-width: min(92vw, 540px); padding: 9px 14px; border-radius: 10px; background: #1f2937; color: #ffffff; font-size: 12.5px; line-height: 1.45; box-shadow: 0 10px 30px rgba(0,0,0,.22); }
.dshrc-toast.success { background: var(--dshrc-success); }
.dshrc-toast.error { background: var(--dshrc-error); }
.dshrc-sidebar-icon { display: inline-flex; align-items: center; justify-content: center; }
@media (min-width: 980px) {
  .dshrc-content.has-detail { grid-template-columns: minmax(0, 1fr) 430px; }
  .dshrc-detail { position: sticky; top: 12px; max-height: calc(100vh - 110px); overflow-y: auto; }
}
@media (max-width: 979px) {
  .dshrc-root { padding: 13px 12px 28px; }
  .dshrc-stats { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .dshrc-result-count { width: 100%; margin-left: 0; }
  .dshrc-content.has-detail { grid-template-columns: minmax(0, 1fr); }
  .dshrc-detail-backdrop { display: block; position: fixed; inset: 0; z-index: 80; background: rgba(0,0,0,.36); }
  .dshrc-detail { position: fixed; left: 0; right: 0; bottom: 0; z-index: 81; max-height: 88vh; overflow-y: auto; border-radius: 16px 16px 0 0; border-bottom: none; padding: 15px 15px calc(18px + env(safe-area-inset-bottom, 0px)); box-shadow: 0 -10px 36px rgba(0,0,0,.2); }
}
@media (max-width: 560px) {
  .dshrc-title { font-size: 19px; }
  .dshrc-actions { width: 100%; }
  .dshrc-actions .dshrc-btn { flex: 1 1 auto; }
  .dshrc-auto { flex: 1 1 100%; }
  .dshrc-toolbar .dshrc-select { flex: 1 1 140px; }
  .dshrc-meta-grid { grid-template-columns: minmax(0, 1fr); }
  .dshrc-card { padding: 11px 12px; }
}
`

function injectStyles() {
  if (typeof document === 'undefined') return null
  const existing = document.querySelector(`style[data-plugin-css="${STYLE_ID}"]`)
  if (existing) return existing
  const style = document.createElement('style')
  style.dataset.plugin = 'dsh-redis-context'
  style.dataset.pluginCss = STYLE_ID
  style.textContent = CSS_TEXT
  document.head.appendChild(style)
  return style
}

/* ------------------------------------------------------------------ */
/* plugin entry                                                        */
/* ------------------------------------------------------------------ */

export const name = 'dsh-redis-context'
export const inject = ['slots']

export function apply(ctx) {
  ctx.effect(() => {
    const style = injectStyles()
    return () => {
      if (style && style.parentNode) style.parentNode.removeChild(style)
    }
  }, 'dsh-redis-context: styles')

  ctx.slots.inject('sidebar.panellist', () =>
    ctx.slots.register(
      {
        name: 'sidebar.panellist',
        id: 'dsh-redis-context',
        order: 30,
        label: () => 'Redis 记忆',
      },
      SidebarIcon,
    ),
  )

  ctx.slots.inject('main', () =>
    ctx.slots.register(
      {
        name: 'main',
        key: 'dsh-redis-context',
      },
      MainPanel,
    ),
  )
}
