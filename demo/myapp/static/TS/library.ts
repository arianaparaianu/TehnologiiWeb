// API Card
// API Name: Open Library
// Base URL: https://openlibrary.org
// Endpoint used: /search.json?q=python&limit=10
// HTTP method: GET
// Status code seen: 200
// Fields used: numFound, docs, title, author_name,
// first_publish_year, cover_i

interface Book {
    title: string;
    author_name?: string[];
    first_publish_year?: number;
    cover_i?: number;
}

interface OpenLibraryResponse {
    numFound: number;
    docs: Book[];
}

async function getJSON<T>(url: string): Promise<T> {
    const controller = new AbortController();

    const timer = setTimeout(() => controller.abort(), 5000);

    try {
        const response = await fetch(url, {
            signal: controller.signal
        });

        if (!response.ok) {
            throw new Error(`HTTP ${response.status}`);
        }

        return await response.json() as T;

    } finally {
        clearTimeout(timer);
    }
}

const statusEl = document.getElementById("status") as HTMLElement;
const resultsEl = document.getElementById("bookResults") as HTMLElement;
const searchForm = document.getElementById("searchForm") as HTMLFormElement;
const queryInput = document.getElementById("searchInput") as HTMLInputElement;
const searchBtn = searchForm.querySelector("button") as HTMLButtonElement;

function setStatus(text: string): void {
    statusEl.textContent = text;
}

function createCard(book: Book): HTMLElement {
    const card = document.createElement("div");
    card.className = "card";

    if (book.cover_i) {
        const image = document.createElement("img");
        image.src = `https://covers.openlibrary.org/b/id/${book.cover_i}-M.jpg`;
        image.alt = book.title;
        card.appendChild(image);
    }

    const title = document.createElement("h3");
    title.textContent = book.title;

    const author = document.createElement("p");
    author.textContent = "Autor: " +
        (book.author_name?.join(", ") || "Necunoscut");

    const year = document.createElement("p");
    year.textContent = "Anul publicării: " +
        (book.first_publish_year ?? "Necunoscut");

    card.appendChild(title);
    card.appendChild(author);
    card.appendChild(year);

    return card;
}

function render(items: Book[]): void {
    resultsEl.textContent = "";

    if (items.length === 0) {
        setStatus("No results found.");
        return;
    }

    items.forEach(item => {
        resultsEl.appendChild(createCard(item));
    });

    setStatus(`Loaded ${items.length} result(s).`);
}

function buildURL(query: string): string {
    const BASE_URL = "https://openlibrary.org/search.json";

    return `${BASE_URL}?q=${encodeURIComponent(query)}&limit=10`;
}

async function search(): Promise<void> {
    const query = queryInput.value.trim();

    if (!query) {
        setStatus("Please enter a search term.");
        return;
    }

    searchBtn.disabled = true;
    setStatus("Loading...");
    resultsEl.textContent = "";

    try {
        const data = await getJSON<OpenLibraryResponse>(
            buildURL(query)
        );

        render(data.docs);

        if (data.docs.length > 0) {
            setStatus(
                `Loaded ${data.docs.length} result(s). Total: ${data.numFound}`
            );
        }

        localStorage.setItem("lastQuery", query);

    } catch (err: unknown) {
        if (err instanceof Error && err.name === "AbortError") {
            setStatus("Load failed: Request timeout (5 seconds).");
        } else {
            const msg = err instanceof Error
                ? err.message
                : "Unknown error";

            setStatus(`Load failed: ${msg}`);
        }

    } finally {
        searchBtn.disabled = false;
    }
}

searchForm.addEventListener("submit", (e) => {
    e.preventDefault();
    search();
});

window.addEventListener("DOMContentLoaded", () => {
    const lastQuery = localStorage.getItem("lastQuery");

    if (lastQuery) {
        queryInput.value = lastQuery;
    }
});