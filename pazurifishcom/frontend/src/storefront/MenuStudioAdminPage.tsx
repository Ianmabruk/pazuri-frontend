import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent, type DragEvent, type FormEvent } from 'react'
import { ArrowDown, ArrowUp, ImagePlus, Pencil, Plus, RefreshCw, Search, Trash2, Upload, X } from 'lucide-react'
import { apiUrl } from '../lib/api'
import type { MenuPoster } from './MenuDashboardPage'
import './MenuStudioAdminPage.css'

type PosterForm = {
  title: string
  category: string
  image_url: string
  description: string
  price: string
  display_order: string
  is_published: boolean
}

type StatusFilter = 'all' | 'published' | 'unpublished'

const INITIAL_FORM: PosterForm = {
  title: '',
  category: 'Promotions',
  image_url: '',
  description: '',
  price: '',
  display_order: '',
  is_published: false,
}

const CATEGORY_OPTIONS = [
  'Raw Fish Butchery',
  'Cooked Fish & Kraft Kitchen',
  'Combos & Snacks',
  'Others',
  'Promotions',
]

const isMenuPosterRecord = (value: unknown): value is MenuPoster => {
  if (!value || typeof value !== 'object') return false
  const poster = value as MenuPoster
  return Number.isInteger(poster.id)
    && typeof poster.title === 'string'
    && typeof poster.category === 'string'
    && typeof poster.image_url === 'string'
    && typeof poster.description === 'string'
    && Number.isFinite(poster.price)
    && (poster.source_type === 'upload' || poster.source_type === 'featured_menu')
    && (poster.source_featured_menu_id === null || Number.isInteger(poster.source_featured_menu_id))
    && typeof poster.is_published === 'boolean'
    && Number.isInteger(poster.display_order)
}

async function adminRequest(path: string, init: RequestInit = {}) {
  const token = localStorage.getItem('pazuri-admin-token')
  if (!token) throw new Error('Administrator session is missing. Sign in again.')
  const headers = new Headers(init.headers)
  headers.set('Authorization', `Bearer ${token}`)
  if (init.body && !(init.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }
  const response = await fetch(apiUrl(path), { ...init, headers })
  const payload = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(payload.error || 'The Menu Studio request failed.')
  return payload
}

export default function MenuStudioAdminPage() {
  const [posters, setPosters] = useState<MenuPoster[]>([])
  const [form, setForm] = useState<PosterForm>(INITIAL_FORM)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [uploadProgress, setUploadProgress] = useState(0)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [dragging, setDragging] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const loadData = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const { posters: savedPosters } = await adminRequest('admin/menu/posters')
      if (!Array.isArray(savedPosters) || !savedPosters.every(isMenuPosterRecord)) {
        throw new Error('The Menu Studio service returned invalid poster data.')
      }
      setPosters(savedPosters)
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Unable to load menu posters.')
      setLoading(false)
      return
    }

    setLoading(false)
  }, [])

  useEffect(() => {
    void loadData()
  }, [loadData])

  const visiblePosters = useMemo(() => {
    const query = search.trim().toLocaleLowerCase()
    return posters.filter((poster) => {
      const matchesStatus = statusFilter === 'all'
        || (statusFilter === 'published' ? poster.is_published : !poster.is_published)
      const matchesSearch = !query
        || `${poster.title} ${poster.category} ${poster.description}`.toLocaleLowerCase().includes(query)
      return matchesStatus && matchesSearch
    })
  }, [posters, search, statusFilter])

  const updateForm = (updates: Partial<PosterForm>) => setForm((current) => ({ ...current, ...updates }))

  const startNewPoster = () => {
    setEditingId(null)
    setForm({ ...INITIAL_FORM, is_published: false })
    setError('')
    setMessage('')
  }

  const startEditing = (poster: MenuPoster) => {
    setEditingId(poster.id)
    setForm({
      title: poster.title,
      category: poster.category,
      image_url: poster.image_url,
      description: poster.description || '',
      price: String(poster.price),
      display_order: String(poster.display_order),
      is_published: poster.is_published,
    })
    setError('')
    setMessage('')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const uploadPosterImage = (file: File) => new Promise<string>((resolve, reject) => {
    const allowedTypes = new Set(['image/jpeg', 'image/png', 'image/webp'])
    if (!allowedTypes.has(file.type)) {
      reject(new Error('Choose a JPG, PNG, or WebP image.'))
      return
    }
    if (file.size === 0 || file.size > 5 * 1024 * 1024) {
      reject(new Error('Choose an image that is no larger than 5 MB.'))
      return
    }
    const token = localStorage.getItem('pazuri-admin-token')
    if (!token) {
      reject(new Error('Administrator session is missing. Sign in again.'))
      return
    }
    const request = new XMLHttpRequest()
    const body = new FormData()
    body.append('file', file)
    request.open('POST', apiUrl('admin/uploads'))
    request.setRequestHeader('Authorization', `Bearer ${token}`)
    request.upload.onprogress = (event) => {
      if (event.lengthComputable) setUploadProgress(Math.round((event.loaded / event.total) * 100))
    }
    request.onload = () => {
      let payload: { image_url?: string; url?: string; error?: string } = {}
      try {
        payload = JSON.parse(request.responseText)
      } catch {
        reject(new Error('The image service returned an invalid response.'))
        return
      }
      if (request.status < 200 || request.status >= 300) {
        reject(new Error(payload.error || 'Image upload failed.'))
        return
      }
      const imageUrl = payload.image_url || payload.url
      if (typeof imageUrl !== 'string' || !imageUrl) {
        reject(new Error('The image service did not return an image URL.'))
        return
      }
      resolve(imageUrl)
    }
    request.onerror = () => reject(new Error('Network error while uploading the image.'))
    request.onabort = () => reject(new Error('Image upload was cancelled.'))
    request.send(body)
  })

  const handleFile = async (file?: File) => {
    if (!file) return
    setError('')
    setMessage('')
    setUploading(true)
    setUploadProgress(0)
    try {
      const imageUrl = await uploadPosterImage(file)
      updateForm({ image_url: imageUrl })
      setUploadProgress(100)
      setMessage('Image uploaded and ready to save.')
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : 'Image upload failed.')
    } finally {
      setUploading(false)
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  const onFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    void handleFile(event.target.files?.[0])
  }

  const onDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault()
    setDragging(false)
    void handleFile(event.dataTransfer.files[0])
  }

  const savePoster = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const price = Number(form.price)
    if (!form.title.trim() || !form.category.trim() || !form.image_url.trim() || !Number.isFinite(price) || price <= 0) {
      setError('Add a title, category, image, and positive price before saving.')
      return
    }
    const displayOrder = form.display_order === '' ? posters.length : Number(form.display_order)
    if (!Number.isInteger(displayOrder) || displayOrder < 0) {
      setError('Display order must be a non-negative whole number.')
      return
    }
    setSaving(true)
    setError('')
    setMessage('')
    try {
      const payload = {
        ...form,
        title: form.title.trim(),
        category: form.category.trim(),
        image_url: form.image_url.trim(),
        description: form.description.trim(),
        price,
        is_published: form.is_published,
        display_order: displayOrder,
      }
      await adminRequest(editingId ? `admin/menu/posters/${editingId}` : 'admin/menu/posters', {
        method: editingId ? 'PUT' : 'POST',
        body: JSON.stringify(payload),
      })
      setMessage(editingId ? 'Poster changes saved.' : 'Poster created successfully.')
      window.dispatchEvent(new CustomEvent('pazuri-menu-updated'))
      setEditingId(null)
      setForm(INITIAL_FORM)
      await loadData()
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Unable to save the poster.')
    } finally {
      setSaving(false)
    }
  }

  const togglePublished = async (poster: MenuPoster) => {
    setError('')
    setMessage('')
    try {
      await adminRequest(`admin/menu/posters/${poster.id}`, {
        method: 'PUT',
        body: JSON.stringify({ ...poster, is_published: !poster.is_published }),
      })
      setMessage(poster.is_published ? 'Poster unpublished.' : 'Poster published.')
      window.dispatchEvent(new CustomEvent('pazuri-menu-updated'))
      await loadData()
    } catch (updateError) {
      setError(updateError instanceof Error ? updateError.message : 'Unable to update publication status.')
    }
  }

  const deletePoster = async (poster: MenuPoster) => {
    if (!window.confirm(`Remove "${poster.title}" from the menu gallery? Existing orders will be preserved.`)) return
    setError('')
    setMessage('')
    try {
      await adminRequest(`admin/menu/posters/${poster.id}`, { method: 'DELETE' })
      setMessage('Poster removed from the gallery.')
      window.dispatchEvent(new CustomEvent('pazuri-menu-updated'))
      if (editingId === poster.id) startNewPoster()
      await loadData()
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : 'Unable to remove the poster.')
    }
  }

  const reorderPoster = async (poster: MenuPoster, direction: -1 | 1) => {
    const ordered = [...posters].sort((a, b) => a.display_order - b.display_order || a.id - b.id)
    const index = ordered.findIndex((item) => item.id === poster.id)
    const nextIndex = index + direction
    if (index < 0 || nextIndex < 0 || nextIndex >= ordered.length) return
    ;[ordered[index], ordered[nextIndex]] = [ordered[nextIndex], ordered[index]]
    setError('')
    setMessage('')
    try {
      await adminRequest('admin/menu/posters/reorder', {
        method: 'PUT',
        body: JSON.stringify({ poster_ids: ordered.map((item) => item.id) }),
      })
      setMessage('Poster order updated.')
      window.dispatchEvent(new CustomEvent('pazuri-menu-updated'))
      await loadData()
    } catch (reorderError) {
      setError(reorderError instanceof Error ? reorderError.message : 'Unable to reorder posters.')
    }
  }

  const allCount = posters.length
  const publishedCount = posters.filter((poster) => poster.is_published).length
  const unpublishedCount = allCount - publishedCount

  return (
    <div className="menu-studio-admin">
      <header className="menu-studio-heading">
        <div>
          <p className="menu-studio-kicker">Poster gallery management</p>
          <h2>Menu Studio</h2>
          <p>Upload complete menu artwork and publish the menu for the public website.</p>
        </div>
        <div className="menu-studio-heading-actions">
          <button type="button" className="menu-studio-secondary" onClick={() => void loadData()} disabled={loading}>
            <RefreshCw size={16} aria-hidden="true" /> Refresh
          </button>
          <button type="button" className="menu-studio-primary" onClick={startNewPoster}>
            <Plus size={17} aria-hidden="true" /> Upload Poster
          </button>
        </div>
      </header>

      <div className="menu-studio-stats" aria-label="Poster counts">
        <button type="button" className={statusFilter === 'all' ? 'active' : ''} onClick={() => setStatusFilter('all')}>
          <span>All posters</span><strong>{allCount}</strong>
        </button>
        <button type="button" className={statusFilter === 'published' ? 'active' : ''} onClick={() => setStatusFilter('published')}>
          <span>Published</span><strong>{publishedCount}</strong>
        </button>
        <button type="button" className={statusFilter === 'unpublished' ? 'active' : ''} onClick={() => setStatusFilter('unpublished')}>
          <span>Unpublished</span><strong>{unpublishedCount}</strong>
        </button>
      </div>

      {(error || message) && (
        <div className={error ? 'menu-studio-notice error' : 'menu-studio-notice success'} role={error ? 'alert' : 'status'}>
          <span>{error || message}</span>
          <button type="button" onClick={() => { setError(''); setMessage('') }} aria-label="Dismiss message"><X size={16} /></button>
        </div>
      )}

      <div className="menu-studio-layout">
        <section className="menu-studio-panel menu-studio-form-panel" aria-label={editingId ? 'Edit menu poster' : 'Create menu poster'}>
          <div className="menu-studio-panel-heading">
            <div className="menu-studio-panel-icon"><ImagePlus size={19} aria-hidden="true" /></div>
            <div>
              <h3>{editingId ? 'Edit poster' : 'Create a poster'}</h3>
              <p>{editingId ? 'Update gallery details without changing its source entry.' : 'Upload complete menu artwork, then publish it to the customer gallery.'}</p>
            </div>
            {editingId && <button type="button" className="menu-studio-icon-button" onClick={startNewPoster} aria-label="Cancel editing"><X size={17} /></button>}
          </div>

          <form onSubmit={savePoster} className="menu-studio-form">
            <div
              className={`menu-studio-upload-zone${dragging ? ' dragging' : ''}`}
              onDragOver={(event) => { event.preventDefault(); setDragging(true) }}
              onDragLeave={() => setDragging(false)}
              onDrop={onDrop}
            >
              {form.image_url ? (
                <img className="menu-studio-preview" src={form.image_url} alt="Menu poster upload preview" />
              ) : (
                <div className="menu-studio-upload-prompt">
                  <Upload size={27} aria-hidden="true" />
                  <strong>Drop a menu poster here</strong>
                  <span>JPG, PNG, or WebP · maximum 5 MB</span>
                </div>
              )}
              <div className="menu-studio-upload-actions">
                <input ref={fileInputRef} type="file" accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp" onChange={onFileChange} aria-label="Upload menu poster image" />
                <button type="button" className="menu-studio-secondary" onClick={() => fileInputRef.current?.click()} disabled={uploading}>
                  {uploading ? 'Uploading…' : form.image_url ? 'Replace image' : 'Choose image'}
                </button>
                {form.image_url && <button type="button" className="menu-studio-link-button" onClick={() => updateForm({ image_url: '' })}>Remove image</button>}
              </div>
              {uploading && (
                <div className="menu-studio-progress" role="status" aria-live="polite">
                  <span style={{ width: `${uploadProgress}%` }} />
                  <small>{uploadProgress}% uploaded</small>
                </div>
              )}
            </div>

            <label className="menu-studio-field">
              <span>Poster title <b aria-hidden="true">*</b></span>
              <input value={form.title} maxLength={200} onChange={(event) => updateForm({ title: event.target.value })} required placeholder="e.g. Weekend Family Feast" />
            </label>

            <div className="menu-studio-field-grid">
              <label className="menu-studio-field">
                <span>Category <b aria-hidden="true">*</b></span>
                <select value={form.category} onChange={(event) => updateForm({ category: event.target.value })} required>
                  {[...new Set([...CATEGORY_OPTIONS, form.category])].map((option) => <option key={option} value={option}>{option}</option>)}
                </select>
              </label>
              <label className="menu-studio-field">
                <span>Displayed price (KES) <b aria-hidden="true">*</b></span>
                <input type="number" min="1" step="1" value={form.price} onChange={(event) => updateForm({ price: event.target.value })} required placeholder="1200" />
              </label>
              <label className="menu-studio-field">
                <span>Display order</span>
                <input type="number" min="0" step="1" value={form.display_order} onChange={(event) => updateForm({ display_order: event.target.value })} placeholder={String(posters.length)} />
              </label>
            </div>

            <label className="menu-studio-field">
              <span>Image URL</span>
              <input type="text" value={form.image_url} onChange={(event) => updateForm({ image_url: event.target.value })} placeholder="https://… or /images/…" />
              <small>Use an existing secure image URL or upload a file above.</small>
            </label>

            <label className="menu-studio-field">
              <span>Short description <small>Optional</small></span>
              <textarea value={form.description} maxLength={500} rows={3} onChange={(event) => updateForm({ description: event.target.value })} placeholder="A short note to help customers browse." />
            </label>

            <label className="menu-studio-publish-toggle">
              <input type="checkbox" checked={form.is_published} onChange={(event) => updateForm({ is_published: event.target.checked })} />
              <span><strong>Publish this poster</strong><small>Published posters appear in the customer menu gallery.</small></span>
            </label>

            <div className="menu-studio-form-actions">
              <button type="submit" className="menu-studio-primary" disabled={saving || uploading}>
                {saving ? 'Saving…' : editingId ? 'Save changes' : 'Save poster'}
              </button>
              {editingId && <button type="button" className="menu-studio-secondary" onClick={startNewPoster}>Cancel</button>}
            </div>
          </form>
        </section>

      </div>

      <section className="menu-studio-panel menu-studio-library" aria-label="Menu poster library">
        <div className="menu-studio-library-heading">
          <div>
            <h3>Your posters</h3>
            <p>Manage publication, update artwork, and arrange gallery order.</p>
          </div>
          <label className="menu-studio-search">
            <Search size={16} aria-hidden="true" />
            <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search posters" aria-label="Search poster library" />
          </label>
        </div>

        {loading ? (
          <div className="menu-studio-loading" role="status">Loading posters…</div>
        ) : visiblePosters.length === 0 ? (
          <div className="menu-studio-empty">No posters match this view. Upload a poster to add it to the menu.</div>
        ) : (
          <div className="menu-studio-poster-grid">
            {visiblePosters.map((poster) => (
              <article className="menu-studio-poster-card" key={poster.id}>
                <div className="menu-studio-card-image">
                  <img src={poster.image_url} alt={`${poster.title} preview`} loading="lazy" />
                  <span className={poster.is_published ? 'menu-studio-status published' : 'menu-studio-status unpublished'}>
                    {poster.is_published ? 'Published' : 'Unpublished'}
                  </span>
                </div>
                <div className="menu-studio-card-content">
                  <div className="menu-studio-card-title-row">
                    <div>
                      <h4>{poster.title}</h4>
                      <span>{poster.category} · KSh {Number(poster.price).toLocaleString()}</span>
                    </div>
                  </div>
                  {poster.description && <p>{poster.description}</p>}
                  <div className="menu-studio-card-actions">
                    <button type="button" onClick={() => startEditing(poster)} aria-label={`Edit ${poster.title}`}><Pencil size={15} /> Edit</button>
                    <button type="button" onClick={() => void togglePublished(poster)}>{poster.is_published ? 'Unpublish' : 'Publish'}</button>
                    <button type="button" onClick={() => void reorderPoster(poster, -1)} aria-label={`Move ${poster.title} up`}><ArrowUp size={15} /></button>
                    <button type="button" onClick={() => void reorderPoster(poster, 1)} aria-label={`Move ${poster.title} down`}><ArrowDown size={15} /></button>
                    <button type="button" className="delete" onClick={() => void deletePoster(poster)} aria-label={`Delete ${poster.title}`}><Trash2 size={15} /></button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
