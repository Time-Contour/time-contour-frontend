import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { navigation } from '../app/navigation'
import { Icon } from '../components/ui/Icon'
import { DIALOG_EXIT_MS } from '../hooks/usePresence'

const destinations = [
  ...navigation,
  { path: '/profile', label: 'Личный кабинет', icon: 'user' as const },
  { path: '/profile?tab=security', label: 'Пароль и электронная почта', icon: 'lock' as const },
  { path: '/profile?tab=preferences', label: 'Настройки интерфейса', icon: 'settings' as const },
]

export function NavigationSearch() {
  const dialog = useRef<HTMLDialogElement>(null)
  const [query, setQuery] = useState('')
  const [closing, setClosing] = useState(false)
  const closingRef = useRef(false)
  const timer = useRef<number | undefined>(undefined)
  const searchInput = useRef<HTMLInputElement>(null)
  const location = useLocation()

  const closeSearch = useCallback(() => {
    const element = dialog.current
    if (!element?.open || closingRef.current) return
    closingRef.current = true
    setClosing(true)
    timer.current = window.setTimeout(() => {
      if (element.open) element.close()
      closingRef.current = false
      setClosing(false)
    }, DIALOG_EXIT_MS)
  }, [])

  const openSearch = useCallback(() => {
    const element = dialog.current
    if (!element) return
    if (timer.current) window.clearTimeout(timer.current)
    closingRef.current = false
    setClosing(false)
    if (!element.open) element.showModal()
    searchInput.current?.focus()
  }, [])

  useEffect(
    () => () => {
      if (timer.current) window.clearTimeout(timer.current)
    },
    [],
  )

  useEffect(() => {
    const element = dialog.current
    if (element?.open) {
      if (timer.current) window.clearTimeout(timer.current)
      closingRef.current = false
      setClosing(false)
      element.close()
    }
  }, [location.key])

  useEffect(() => {
    const open = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        openSearch()
      }
    }
    window.addEventListener('keydown', open)
    return () => window.removeEventListener('keydown', open)
  }, [openSearch])

  const matches = destinations.filter((item) =>
    item.label.toLocaleLowerCase('ru').includes(query.trim().toLocaleLowerCase('ru')),
  )

  return (
    <>
      <button
        type="button"
        className="search-trigger"
        onClick={openSearch}
        aria-label="Поиск по разделам"
        title="Поиск по разделам (Ctrl K)"
      >
        <Icon name="search" size={18} />
        <span>Поиск разделов…</span>
        <kbd>Ctrl K</kbd>
      </button>
      <dialog
        className="navigation-search"
        ref={dialog}
        aria-labelledby="search-heading"
        data-closing={closing ? 'true' : undefined}
        onCancel={(event) => {
          event.preventDefault()
          closeSearch()
        }}
        onClose={() => {
          closingRef.current = false
          setClosing(false)
          setQuery('')
        }}
        onClick={(event) => {
          if (event.target === event.currentTarget) closeSearch()
        }}
      >
        <div className="search-heading">
          <h2 id="search-heading">Поиск по разделам</h2>
          <button
            type="button"
            className="icon-button"
            aria-label="Закрыть поиск"
            onClick={closeSearch}
          >
            <Icon name="close" />
          </button>
        </div>
        <label className="field">
          Название раздела
          <input
            ref={searchInput}
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Например, настройки"
          />
        </label>
        <ul>
          {matches.map((item) => (
            <li key={item.path}>
              <Link to={item.path} onClick={closeSearch}>
                <Icon name={item.icon} />
                <span>{item.label}</span>
                <Icon name="arrow" size={16} />
              </Link>
            </li>
          ))}
        </ul>
        {!matches.length && <p className="muted">Подходящих разделов нет.</p>}
      </dialog>
    </>
  )
}
