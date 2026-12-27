import { useState } from 'react';

import { parseWorldSeed } from '@/world/normalize';
import type { WorldSeed } from '@/types/world';

const PLACEHOLDER = `{
  "config": { "title": "My World" },
  "islands": [{ "id": "work", "title": "Work", "biome": "studio", "color": "#e8a15a", "order": 1 }],
  "nodes": [],
  "connections": [],
  "updates": []
}`;

export function SeedImport({
	onImport,
}: {
	onImport: (seed: WorldSeed) => Promise<void>;
}) {
	const [text, setText] = useState('');
	const [error, setError] = useState<string | null>(null);
	const [busy, setBusy] = useState(false);

	const submit = async (raw: string) => {
		setBusy(true);
		setError(null);
		try {
			const seed = parseWorldSeed(JSON.parse(raw) as unknown);
			await onImport(seed);
		} catch (err) {
			setError(err instanceof Error ? err.message : 'Could not import that JSON.');
		} finally {
			setBusy(false);
		}
	};

	return (
		<div className="seed-panel">
			<h2>Seed your world</h2>
			<p>
				Firestore is empty. Paste or upload a private JSON seed that matches the world
				schema. Keep personal details out of Git — this import writes only to Firestore.
			</p>
			<textarea
				value={text}
				onChange={(event) => setText(event.target.value)}
				placeholder={PLACEHOLDER}
				spellCheck={false}
			/>
			<div className="seed-actions">
				<label className="world-btn ghost">
					Upload JSON
					<input
						type="file"
						accept="application/json,.json"
						hidden
						onChange={async (event) => {
							const file = event.target.files?.[0];
							if (!file) return;
							const raw = await file.text();
							setText(raw);
							await submit(raw);
						}}
					/>
				</label>
				<button
					type="button"
					className="world-btn"
					disabled={busy || !text.trim()}
					onClick={() => void submit(text)}
				>
					{busy ? 'Importing…' : 'Import seed'}
				</button>
			</div>
			{error && <p className="seed-error">{error}</p>}
		</div>
	);
}
