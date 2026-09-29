import { createPortal } from "react-dom";


interface PropsType extends React.DetailedHTMLProps<React.HTMLAttributes<HTMLDivElement>, HTMLDivElement> {
    onClose?: () => void;
}

export default function Portal({ onClose, className, ...props }: PropsType) {
    return (
        createPortal(
            <div onClick={onClose ? e => e.target === e.currentTarget && onClose() : undefined} className={`fixed inset-0 z-50 flex bg-ink/30 backdrop-blur-sm transition-opacity ${className}`} {...props} />,
            document.body
        )
    )
}