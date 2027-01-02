import { useRef, useState } from 'react';
import {
	Camera,
	Check,
	Clock3,
	Heart,
	ListChecks,
	ListOrdered,
	Minus,
	Pencil,
	Plus,
	Search,
	UsersRound,
	X,
} from 'lucide-react';
import { lines, scale, type Recipe } from './model';
import { useBook } from './useBook';
import { Editor, Heading, Status } from './Shared';
import bookArt from './art/book.svg';
import './recipes.css';

// Store only a small, metadata-free thumbnail alongside the recipe.
async function thumbnail(file: File) {
	const bitmap = await createImageBitmap(file);
	const canvas = document.createElement('canvas');
	canvas.width = 720;
	canvas.height = 480;
	const factor = Math.max(
		canvas.width / bitmap.width,
		canvas.height / bitmap.height,
	);
	const w = bitmap.width * factor,
		h = bitmap.height * factor;
	canvas
		.getContext('2d')!
		.drawImage(bitmap, (canvas.width - w) / 2, (canvas.height - h) / 2, w, h);
	bitmap.close();
	return canvas.toDataURL('image/jpeg', 0.77);
}

function Meta({ recipe: r }: { recipe: Recipe }) {
	return (
		<div className="meta">
			{!!r.minutes && (
				<span>
					<Clock3 />
					{r.minutes} min
				</span>
			)}
			{!!r.servings && (
				<span>
					<UsersRound />
					Serves {r.servings}
				</span>
			)}
			{!r.minutes && !r.servings && !!r.ingredients && (
				<span>{lines(r.ingredients).length} ingredients</span>
			)}
		</div>
	);
}

function Cook({
	recipe: r,
	edit,
}: {
	recipe: Recipe;

	edit: () => void;
}) {
	const [count, setCount] = useState(r.servings || 1);
	const ingredients = lines(r.ingredients),
		steps = lines(r.steps);
	const [step, setStep] = useState(0);
	const list = useRef<HTMLElement>(null);
	const method = useRef<HTMLElement>(null);
	return (
		<article className="cook-page">
			<div className="recipe-title">
				<h1>{r.title}</h1>
				<div className="cook-tools">
					<Meta recipe={r.servings ? { ...r, servings: count } : r} />
					<button onClick={edit}>
						<Pencil />
						Edit recipe
					</button>
				</div>
			</div>
			{r.photo && <img src={r.photo} className="dish" alt="" />}
			<div className="cook-grid">
				<section ref={list}>
					<div className="spread">
						<h3>Ingredients</h3>
						{ingredients.length > 0 && (
							<div className="counter">
								<button
									className="icon-btn"
									aria-label="Decrease servings"
									disabled={count <= 1}
									onClick={() => setCount(count - 1)}
								>
									<Minus />
								</button>
								<span aria-live="polite">
									{count}
									{r.servings ? (count === 1 ? ' serving' : ' servings') : '×'}
								</span>
								<button
									className="icon-btn"
									aria-label="Increase servings"
									onClick={() => setCount(count + 1)}
								>
									<Plus />
								</button>
							</div>
						)}
					</div>
					{ingredients.map((line, i) => (
						<label key={i} className="ingredient">
							<input type="checkbox" />
							<span>{scale(line, count / (r.servings || 1))}</span>
						</label>
					))}
					{!ingredients.length && (
						<p className="muted">No ingredients recorded.</p>
					)}
				</section>
				<section ref={method}>
					<div className="spread">
						<h3>Method</h3>
						{steps.length > 0 && (
							<span className="muted" aria-live="polite">
								{step} / {steps.length} steps
							</span>
						)}
					</div>
					{steps.map((s, i) => (
						<button
							className="instruction"
							key={i}
							aria-pressed={step > i}
							onClick={() => setStep(step > i ? i : i + 1)}
						>
							<span>{step > i ? <Check /> : i + 1}</span>
							{s.replace(/^\d+[.)]\s+/, '')}
						</button>
					))}
					{!steps.length && <p className="muted">No steps recorded.</p>}
				</section>
			</div>
			{ingredients.length > 0 &&
				steps.length > 0 &&
				ingredients.length + steps.length > 6 && (
					<nav className="cook-jump" aria-label="Jump to recipe section">
						<button onClick={() => list.current?.scrollIntoView()}>
							<ListChecks /> Ingredients
						</button>
						<button
							onClick={() => {
								const next =
									step > 0 &&
									method.current?.querySelector(
										'.instruction[aria-pressed="false"]',
									);
								(next || method.current)?.scrollIntoView();
							}}
						>
							<ListOrdered />{' '}
							{step > 0 && step < steps.length
								? 'Step ' + (step + 1) + ' of ' + steps.length
								: 'Method'}
						</button>
					</nav>
				)}
		</article>
	);
}

export default function Recipes({
	uid,
	path,
}: {
	uid: string;
	path: string[];
}) {
	const [selected, mode] = path;
	const { items, create, save, loading, busy, error, clearError } =
		useBook<Recipe>(uid, 'recipes');

	const [favorites, setFavorites] = useState(false);
	const [search, setSearch] = useState('');
	if (loading) return <Status error={error} />;
	const recipe = items.find((i) => i.id === selected);
	const filtered = items.filter(
		(i) =>
			(!favorites || i.favorite) &&
			[i.title, i.ingredients]
				.join(' ')
				.toLowerCase()
				.includes(search.trim().toLowerCase()),
	);

	if (selected === 'new' || (recipe && mode === 'edit'))
		return (
			<RecipeForm
				key={selected}
				initial={recipe}
				create={create}
				busy={busy}
				error={error}
				save={save}
				leave={(id) => {
					clearError();
					if (!recipe) {
						setSearch('');
						setFavorites(false);
					}
					location.replace(id ? '#recipes/' + id : '#recipes');
				}}
			/>
		);
	if (recipe)
		return (
			<Cook
				key={recipe.id}
				recipe={recipe}
				edit={() => {
					location.hash = 'recipes/' + recipe.id + '/edit';
				}}
			/>
		);
	if (selected)
		return (
			<p className="status">
				This recipe is no longer available.{' '}
				<a href="#recipes">Back to recipe book</a>
			</p>
		);
	return (
		<>
			<Heading
				title="Recipe book"
				action="Add recipe"
				add={() => {
					location.hash = 'recipes/new';
				}}
				art={items.length ? undefined : bookArt}
			>
				{!items.length && (
					<p>
						Save a dish you’ve cooked. Next time, adjust the servings and follow
						along step by step.
					</p>
				)}
			</Heading>
			{!!items.length && (
				<>
					<div className="recipe-tools">
						<div className="filters">
							<button
								aria-pressed={!favorites}
								onClick={() => setFavorites(false)}
							>
								All recipes <span>{items.length}</span>
							</button>
							<button
								aria-pressed={favorites}
								onClick={() => setFavorites(true)}
							>
								<Heart />
								Favorites
							</button>
						</div>
						<label className="lookup">
							<Search />
							<input
								type="search"
								value={search}
								onChange={(e) => setSearch(e.target.value)}
								placeholder="Find a dish or ingredient"
								aria-label="Search recipes"
							/>
						</label>
					</div>
					<div className="recipes-grid">
						{filtered.map((item) => (
							<article
								key={item.id}
								className={item.photo ? 'recipe-cover' : 'recipe-card'}
							>
								<button
									aria-label={item.title}
									className="open-recipe"
									onClick={() => {
										location.hash = 'recipes/' + item.id;
									}}
								>
									{item.photo ? (
										<img src={item.photo} alt="" />
									) : (
										<span className="recipe-lines">
											{lines(item.ingredients)
												.slice(0, 3)
												.map((l, i) => (
													<span key={i}>{l}</span>
												))}
										</span>
									)}
									<h2>{item.title}</h2>
									<Meta recipe={item} />
								</button>
								<button
									className="icon-btn heart"
									disabled={busy}
									aria-label={'Favorite ' + item.title}
									aria-pressed={!!item.favorite}
									onClick={() => save({ ...item, favorite: !item.favorite })}
								>
									<Heart />
								</button>
							</article>
						))}
					</div>
					{!filtered.length && (
						<p className="status">
							{search
								? 'No recipes match this search.'
								: 'Tap the heart on a recipe to keep it here.'}
						</p>
					)}
				</>
			)}
			{error && <p role="alert">{error}</p>}
		</>
	);
}

function RecipeForm({
	initial,
	create,
	busy,
	error,
	save,
	leave,
}: {
	initial?: Recipe;
	create: () => Recipe;
	busy: boolean;
	error: string;
	save: (recipe: Recipe, remove?: boolean) => Promise<boolean>;
	leave: (id?: string) => void;
}) {
	const [draft, setDraft] = useState<Recipe>(() => initial ?? create());
	const [processing, setProcessing] = useState(false);
	const [photoError, setPhotoError] = useState('');

	function patch(change: Partial<Recipe>) {
		setDraft((old) => ({ ...old, ...change }));
	}
	async function persist(remove = false) {
		if (await save(draft, remove)) leave(remove ? undefined : draft.id);
	}
	return (
		<Editor
			title={initial ? 'Edit recipe' : 'New recipe'}
			submit="Save recipe"
			onClose={() => leave(initial?.id)}
			onSave={() => persist()}
			onDelete={initial ? () => persist(true) : undefined}
			busy={busy || processing}
			error={error || photoError}
			page
		>
			<div className="recipe-intro">
				<div className="photo-picker">
					{draft.photo ? (
						<>
							<img src={draft.photo} alt="Dish" />
							<button
								type="button"
								className="icon-btn"
								aria-label="Remove photo"
								onClick={() => patch({ photo: '' })}
							>
								<X />
							</button>
						</>
					) : (
						<label>
							<Camera />
							Add photo
							<input
								type="file"
								accept="image/*"
								onChange={async (e) => {
									const file = e.target.files?.[0];
									if (!file) return;
									e.target.value = '';
									setProcessing(true);
									setPhotoError('');
									try {
										patch({ photo: await thumbnail(file) });
									} catch {
										setPhotoError(
											'Couldn’t open that photo. Try a JPEG or PNG.',
										);
									} finally {
										setProcessing(false);
									}
								}}
							/>
						</label>
					)}
				</div>
				<div className="fields">
					<label>
						Recipe name
						<input
							autoFocus
							required
							pattern=".*\S.*"
							value={draft.title}
							onChange={(e) => patch({ title: e.target.value })}
						/>
					</label>
					<div className="pair">
						<label>
							Servings
							<input
								type="number"
								min="1"
								inputMode="numeric"
								value={draft.servings || ''}
								onChange={(e) => patch({ servings: Number(e.target.value) })}
							/>
						</label>
						<label>
							Time (min)
							<input
								type="number"
								min="1"
								inputMode="numeric"
								value={draft.minutes || ''}
								onChange={(e) => patch({ minutes: Number(e.target.value) })}
							/>
						</label>
					</div>
				</div>
			</div>
			<div className="recipe-copy">
				<label>
					Ingredients
					<textarea
						rows={8}
						placeholder="One ingredient per line, quantity first"
						value={draft.ingredients ?? ''}
						onChange={(e) => patch({ ingredients: e.target.value })}
					/>
				</label>
				<label>
					Method
					<textarea
						rows={8}
						placeholder="One step per line"
						value={draft.steps ?? ''}
						onChange={(e) => patch({ steps: e.target.value })}
					/>
				</label>
			</div>
		</Editor>
	);
}
