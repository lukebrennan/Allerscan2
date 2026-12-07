import { isAllergenId } from './allergens.ts';
import type { Product } from './product.ts';
import type { Verdict } from './verdict.ts';

export interface HistoryEntry {
	code: string;
	name: string;
	brand: string;
	verdict: Verdict;
	/** Unix milliseconds. */
	at: number;
}

const ALLERGENS_KEY = 'allerscan.allergens';
const HISTORY_KEY = 'allerscan.history';
const HISTORY_LIMIT = 50;

function read<T>(key: string, fallback: T): T {
	try {
		const raw = localStorage.getItem(key);
		return raw ? (JSON.parse(raw) as T) : fallback;
	} catch {
		return fallback;
	}
}

function write(key: string, value: unknown) {
	try {
		localStorage.setItem(key, JSON.stringify(value));
	} catch {
		// Private browsing or a full disk: the app still works for this visit.
	}
}

/**
 * The person's allergens and scan history. Both stay on the device: there is
 * no account, and nothing here is sent to the server.
 */
class Store {
	/** False during server rendering and until the browser has loaded saved data. */
	ready = $state(false);
	allergens = $state<string[]>([]);
	history = $state<HistoryEntry[]>([]);

	/**
	 * Loads saved data. `carried` is a list of allergens handed over in the URL
	 * when the app is first opened from the home screen: it is used only if this
	 * browser has never saved a choice of its own.
	 */
	load(carried: string[] = []) {
		if (this.ready) return;
		const saved = read<unknown>(ALLERGENS_KEY, null);
		if (saved === null && carried.length > 0) {
			this.allergens = carried.filter(isAllergenId);
			write(ALLERGENS_KEY, this.allergens);
		} else {
			this.allergens = Array.isArray(saved)
				? saved.filter((id): id is string => typeof id === 'string' && isAllergenId(id))
				: [];
		}
		const history = read<unknown>(HISTORY_KEY, []);
		this.history = Array.isArray(history) ? (history as HistoryEntry[]) : [];
		this.ready = true;
	}

	toggle(id: string) {
		this.allergens = this.allergens.includes(id)
			? this.allergens.filter((a) => a !== id)
			: [...this.allergens, id];
		write(ALLERGENS_KEY, this.allergens);
	}

	/** Puts a product at the top of the history, replacing any older entry for it. */
	record(product: Pick<Product, 'code' | 'name' | 'brand'>, verdict: Verdict) {
		const entry: HistoryEntry = {
			code: product.code,
			name: product.name,
			brand: product.brand,
			verdict,
			at: Date.now()
		};
		this.history = [entry, ...this.history.filter((h) => h.code !== product.code)].slice(
			0,
			HISTORY_LIMIT
		);
		write(HISTORY_KEY, this.history);
	}

	clearHistory() {
		this.history = [];
		write(HISTORY_KEY, this.history);
	}
}

export const store = new Store();
