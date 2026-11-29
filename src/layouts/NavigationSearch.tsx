import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { navigation } from '../app/navigation'
import { Icon } from '../components/ui/Icon'
const destinations = [
  ...navigation,
  { path: '/profile', label: 'Личный кабинет', icon: 'user' as const },
  { path: '/profile?tab=security', label: 'Пароль и электронная почта', icon: 'lock' as const },
  { path: '/profile?tab=preferences', label: 'Настройки интерфейса', icon: 'settings' as const },
]
export function NavigationSearch() {
  const dialog = useRef<HTMLDialogElement>(null)
  const [query, setQuery] = useState('')
  const searchInput = useRef<HTMLInputElement>(null)
  const location = useLocation()
  const openSearch = useCallback(() => {
    dialog.current?.showModal()
    searchInput.current?.focus()
  }, [])
  useEffect(() => {
    dialog.current?.close()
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
      <button className="search-trigger" onClick={openSearch} aria-label="Поиск по разделам">
        <Icon name="search" size={21} />
        <span>Поиск по разделам…</span>
        <kbd>Ctrl K</kbd>
      </button>
      <dialog
        className="navigation-search"
        ref={dialog}
        aria-labelledby="search-heading"
        onClick={(event) => {
          if (event.target === event.currentTarget) dialog.current?.close()
        }}
      >
        <div className="search-heading">
          <h2 id="search-heading">Поиск по разделам</h2>
          <button
            className="icon-button"
            aria-label="Закрыть поиск"
            onClick={() => dialog.current?.close()}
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
              <Link to={item.path} onClick={() => dialog.current?.close()}>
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
