import { useEffect } from 'react'
import { createPortal } from 'react-dom'

export default function Modal({ isOpen, onClose, title, children, className = 'max-w-lg' }) {
    useEffect(() => {
        if (!isOpen) return

        const handleKeyDown = (e) => {
            if (e.key === 'Escape') onClose()
        }
        document.addEventListener('keydown', handleKeyDown)

        const previousOverflow = document.body.style.overflow
        document.body.style.overflow = 'hidden'

        return () => {
            document.removeEventListener('keydown', handleKeyDown)
            document.body.style.overflow = previousOverflow
        }
    }, [isOpen, onClose])

    if (!isOpen) return null

    return createPortal(
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4"
            onClick={onClose}
        >
            <div
                className={`w-full ${className} bg-white border border-border rounded-xl2 shadow-card`}
                onClick={(e) => e.stopPropagation()}
            >
                {title && (
                    <header className="flex items-start justify-between gap-4 px-6 pt-5 pb-4 border-b border-border">
                        <h3 className="font-display text-lg text-ink">{title}</h3>
                        <button
                            type="button"
                            onClick={onClose}
                            aria-label="Close"
                            className="text-ink/40 hover:text-ink text-xl leading-none -mt-1"
                        >
                            &times;
                        </button>
                    </header>
                )}
                <div className="p-6">{children}</div>
            </div>
        </div>,
        document.body,
    )
}