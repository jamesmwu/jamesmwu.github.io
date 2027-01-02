import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Plus, Trash2, X } from 'lucide-react';

export function Heading({
	title,
	action,
	add,
	art,
	children,
}: {
	title: string;
	action: string;
	add: () => void;
	art?: string;
	children?: ReactNode;
}) {
	return (
		<div className={art ? 'welcome' : 'page-head'}>
			<h1>{title}</h1>
			{art && <img src={art} alt="" />}
			{children}
			<button type="button" className="primary" onClick={add}>
				<Plus />
				{action}
			</button>
		</div>
	);
}

export function Status({ error }: { error: string }) {
	return (
		<p className="status" role="status">
			{error || 'Loading…'}
		</p>
	);
}

type ModalProps = {
	title: string;
	onClose: () => void;
	children: ReactNode;
	page?: boolean;
	busy?: boolean;
};
function Modal({ title, onClose, children, busy }: ModalProps) {
	const ref = useRef<HTMLDialogElement>(null);
	useEffect(() => {
		const dialog = ref.current!;
		dialog.showModal();
		return () => dialog.close();
	}, []);
	return (
		<dialog
			ref={ref}
			onCancel={(e) => {
				e.preventDefault();
				if (!busy) onClose();
			}}
			aria-label={title}
		>
			<div className="modal-head">
				<h2>{title}</h2>
				<button
					type="button"
					className="icon-btn"
					aria-label="Close"
					disabled={busy}
					onClick={onClose}
				>
					<X />
				</button>
			</div>
			{children}
		</dialog>
	);
}

export function Editor({
	onSave,
	onDelete,
	submit,
	busy,
	error,
	page,
	children,
	...props
}: ModalProps & {
	onSave: () => void;
	onDelete?: () => void;
	submit: string;
	error: string;
}) {
	const [confirm, setConfirm] = useState(false);
	const form = (
		<form
			onSubmit={(e) => {
				e.preventDefault();
				if (!confirm) onSave();
			}}
		>
			<fieldset disabled={busy || confirm}>{children}</fieldset>
			{error && <p role="alert">{error}</p>}
			<footer>
				{confirm ? (
					<>
						<strong>Delete permanently?</strong>
						<button
							type="button"
							onClick={() => setConfirm(false)}
							disabled={busy}
						>
							Keep
						</button>
						<button
							className="danger"
							type="button"
							disabled={busy}
							onClick={onDelete}
						>
							Delete
						</button>
					</>
				) : (
					<>
						{onDelete && (
							<button
								type="button"
								className="icon-btn remove"
								disabled={busy}
								onClick={() => setConfirm(true)}
								aria-label="Delete"
							>
								<Trash2 />
							</button>
						)}
						<button type="button" disabled={busy} onClick={props.onClose}>
							Cancel
						</button>
						<button className="primary" type="submit" disabled={busy}>
							{busy ? 'Saving…' : submit}
						</button>
					</>
				)}
			</footer>
		</form>
	);
	return page ? (
		<div className="page-form">
			<h1>{props.title}</h1>
			{form}
		</div>
	) : (
		<Modal {...props} busy={busy}>
			{form}
		</Modal>
	);
}
