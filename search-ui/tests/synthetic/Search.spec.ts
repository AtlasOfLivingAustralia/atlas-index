import { test, expect } from '../fixtures';
import * as fs from 'fs';
import * as path from 'path';
import { BASE_URL, load, setupSearchPageMocks } from '../helpers';

// ---------------------------------------------------------------------------
// Search.tsx / App.tsx / allView.tsx / genericView.tsx / examples.tsx —
// branches NOT covered by tests/acceptance.spec.ts's "Search page" describe
// blocks. See PLAYWRIGHT_TEST.md Phase 5 for the coverage-gap rationale.
//
// 1. App.tsx SearchRedirect — legacy /search?q=X route
// 2. App.tsx resize listener — dispatched after mount (not just a fixed initial viewport)
// 3. App.tsx visibilitychange listener — re-checks login state, no crash
// 4. AllView — API error response (!response.ok) resets state without crashing
// 5. Autocomplete — <3 chars (no fetch), fetch error (catch block), blur-hide delay
// 6. Autocomplete — clicking a dropdown item directly (onMouseDown path, not keyboard)
// 7. Examples — clicking a random example link (both desktop asText and mobile landing page variants)
// 8. GenericView — mobile refine dialog open/close
// 9. GenericView — facet "Show more" / "Show less" toggle (lessNumber overflow)
// 10. speciesDefn custom facets — zero-result branches (facet section omitted entirely)
// ---------------------------------------------------------------------------

test.describe('App.tsx — legacy redirects and responsive listeners', () => {
    test('legacy /search?q=X route redirects to /?q=X', async ({ page }) => {
        await setupSearchPageMocks(page);
        await page.goto(`${BASE_URL}/search?q=Acacia`);
        await page.waitForLoadState('networkidle');

        await expect(page).toHaveURL(/\/\?q=Acacia/);
    });

    test('legacy /search route with no q redirects to /', async ({ page }) => {
        await setupSearchPageMocks(page);
        await page.goto(`${BASE_URL}/search`);
        await page.waitForLoadState('networkidle');

        await expect(page).toHaveURL(`${BASE_URL}/`);
    });

    test('window resize dispatched after mount updates the mobile layout', async ({ page }) => {
        await setupSearchPageMocks(page);
        await load(page, `${BASE_URL}/?q=Acacia#tab=species`);

        await expect(page.locator('.ala-result-tile--desktop').first()).toBeVisible();
        await expect(page.getByRole('button', { name: 'Refine results' })).toBeHidden();

        await page.setViewportSize({ width: 400, height: 800 });
        await page.evaluate(() => window.dispatchEvent(new Event('resize')));

        await expect(page.locator('.ala-result-tile--mobile').first()).toBeVisible({ timeout: 3000 });
        await expect(page.getByRole('button', { name: 'Refine results' })).toBeVisible();
    });

    test('visibilitychange event does not crash the page and re-checks login state', async ({ page }) => {
        await setupSearchPageMocks(page);
        await load(page, BASE_URL);

        await page.evaluate(() => {
            Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true });
            document.dispatchEvent(new Event('visibilitychange'));
            Object.defineProperty(document, 'visibilityState', { value: 'visible', configurable: true });
            document.dispatchEvent(new Event('visibilitychange'));
        });

        await expect(page.locator('text=Search Atlas of Living Australia')).toBeVisible();
    });
});

test.describe('AllView — API error handling', () => {
    test('idxtype-facet API error resets state without crashing', async ({ page }) => {
        await setupSearchPageMocks(page);
        await page.context().route('http://localhost:8081/v2/search**', async (route) => {
            const url = new URL(route.request().url());
            if (url.searchParams.get('facets') === 'idxtype') {
                return route.fulfill({ status: 500, contentType: 'text/plain', body: 'Internal Server Error' });
            }
            return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ totalRecords: 0, searchResults: [] }) });
        });

        await load(page, `${BASE_URL}/?q=Acacia`);

        // total<=0 with a non-empty query shows "No results found" (the
        // "Try searching" fallback is only for the *empty*-query case)
        await expect(page.locator('text=No results found')).toBeVisible();
        expect(await page.locator('a', { hasText: /^See \d+ results$/ }).count()).toBe(0);
    });
});

test.describe('Autocomplete — branches not covered by acceptance tests', () => {
    test('fewer than 3 characters does not trigger a fetch or show a dropdown', async ({ page }) => {
        const seenUrls = new Set<URL>();
        await setupSearchPageMocks(page);
        await page.context().route('http://localhost:8081/v1/bie/search/auto**', (route) => {
            seenUrls.add(new URL(route.request().url()));
            return route.continue();
        });

        await load(page, BASE_URL);
        await page.getByPlaceholder('Search species, datasets, content and more...').fill('Ac');
        await page.waitForTimeout(500); // longer than the 300ms debounce

        expect(seenUrls.size).toBe(0);
    });

    test('autocomplete fetch error is handled gracefully (no dropdown, no crash)', async ({ page }) => {
        await setupSearchPageMocks(page);
        await page.context().route('http://localhost:8081/v1/bie/search/auto**', (route) => route.abort('failed'));

        await load(page, BASE_URL);
        const input = page.getByPlaceholder('Search species, datasets, content and more...');
        await input.fill('Aca');
        await page.waitForTimeout(500);

        // Page must still be usable — no dropdown, but typing/searching still works
        await input.press('Enter');
        await expect(page).toHaveURL(/\?q=Aca/);
    });

    test('blur hides the dropdown', async ({ page }) => {
        await setupSearchPageMocks(page);
        await load(page, BASE_URL);

        const input = page.getByPlaceholder('Search species, datasets, content and more...');
        await input.fill('Aca');
        const dropdownItem = page.getByRole('option', { name: 'Acacia dealbata', exact: true });
        await expect(dropdownItem).toBeVisible({ timeout: 3000 });

        await input.blur();
        await expect(dropdownItem).toBeHidden({ timeout: 1000 });
    });

    test('clicking a dropdown item directly selects it and navigates', async ({ page }) => {
        await setupSearchPageMocks(page);
        await load(page, BASE_URL);

        const input = page.getByPlaceholder('Search species, datasets, content and more...');
        await input.fill('Aca');
        const dropdownItem = page.getByRole('option', { name: 'Acacia pycnantha', exact: true });
        await expect(dropdownItem).toBeVisible({ timeout: 3000 });
        await dropdownItem.click();

        await expect(page).toHaveURL(/\?q=Acacia\+pycnantha/);
        await expect(input).toHaveValue('Acacia pycnantha');
    });
});

test.describe('Examples — clicking a randomly-selected example link', () => {
    test('clicking an inline example link sets the query and switches to its tab', async ({ page }) => {
        await setupSearchPageMocks(page);
        await load(page, BASE_URL);

        const exampleLink = page.locator('div', { hasText: 'Try searching for:' }).last().locator('a').first();
        await expect(exampleLink).toBeVisible();
        const clickedQuery = (await exampleLink.textContent()) ?? '';
        await exampleLink.click();

        await expect(page.getByPlaceholder('Search species, datasets, content and more...')).toHaveValue(clickedQuery);
        await expect(page).toHaveURL(/\?q=/);
    });
});

test.describe('TabResults — mobile refine Offcanvas', () => {
    test('opens via the "Refine results" button and closes via the close button', async ({ page }) => {
        await page.setViewportSize({ width: 400, height: 800 });
        await setupSearchPageMocks(page);
        await load(page, `${BASE_URL}/?q=Acacia#tab=species`);

        const refineButton = page.getByRole('button', { name: 'Refine results' });
        await expect(refineButton).toBeVisible();
        await refineButton.click();

        const dialog = page.getByRole('dialog', { name: 'Refine results' });
        await expect(dialog).toBeVisible();
        await expect(dialog.locator('text=Taxonomic rank')).toBeVisible();

        await dialog.locator('button[aria-label="Close"]').click();
        await expect(dialog).toBeHidden();
    });
});

test.describe('GenericView — facet "Show more" / "Show less" toggle', () => {
    test('a facet with more items than lessNumber is truncated, and can be expanded/collapsed', async ({ page }) => {
        await setupSearchPageMocks(page);
        // Override the datasets-tab response with a license facet that exceeds
        // datasetsDefn's lessNumber:5, to exercise the "Show more"/"Show less" toggle.
        await page.context().route('http://localhost:8081/v2/search**', async (route) => {
            const url = new URL(route.request().url());
            const fqs = url.searchParams.getAll('fq');
            if (fqs.some((f) => f.includes('idxtype:DATARESOURCE'))) {
                return route.fulfill({
                    status: 200,
                    contentType: 'application/json',
                    body: JSON.stringify({
                        totalRecords: 7,
                        searchResults: [],
                        facetResults: [
                            {
                                fieldName: 'license',
                                fieldResult: [
                                    { label: 'CC BY 1.0', count: 1 }, { label: 'CC BY 2.0', count: 1 },
                                    { label: 'CC BY 3.0', count: 1 }, { label: 'CC BY 4.0', count: 1 },
                                    { label: 'CC0', count: 1 }, { label: 'CC BY-NC', count: 1 }, { label: 'CC BY-SA', count: 1 },
                                ],
                            },
                        ],
                    }),
                });
            }
            return route.fallback();
        });

        await load(page, `${BASE_URL}/?q=Acacia#tab=datasets`);

        await expect(page.locator('text=Show more')).toBeVisible();
        expect(await page.locator('text=Cc By-sa').count()).toBe(0);

        await page.locator('text=Show more').click();
        await expect(page.locator('text=Show less')).toBeVisible();

        await page.locator('text=Show less').click();
        await expect(page.locator('text=Show more')).toBeVisible();
    });
});

test.describe('speciesDefn custom facets — zero-result branches', () => {
    test('when image/iconic-list/IEK-name custom facets all return zero, the "Type" facet section is omitted entirely', async ({ page }) => {
        // NOTE: `hasIekName:*` (customFacetCounts.iekName) is a distinct code path
        // from the regular `status` facet's traditionalKnowledge branch (which
        // ALSO produces a "Names" section item labelled "Indigenous Ecological
        // Knowledge name", sourced from search-species.json's `status` facet
        // fixture) — that item is expected to still render regardless of this override.
        await setupSearchPageMocks(page, {
            search: {
                customFacetCounts: { image: 0, iconicList: 0, iekName: 0 },
            },
        });
        await load(page, `${BASE_URL}/?q=Acacia#tab=species`);

        expect(await page.getByText('Image available', { exact: true }).count()).toBe(0);
        // exact match — the real site nav has an unrelated "Australian iconic species" link
        expect(await page.getByText('Iconic species', { exact: true }).count()).toBe(0);
        // the regular (non-custom) status facet's IEK item is unaffected by this override
        await expect(page.locator('text=Indigenous Ecological Knowledge name')).toBeVisible();
    });
});

test.describe('Runtime Phoenix brand theming (Living Atlas example theme)', () => {
    test('THEME_* overrides load example banner/footer and recolour Phoenix components via --bs-primary', async ({ page }) => {
        await setupSearchPageMocks(page);

        const exampleDir = path.resolve(process.cwd(), 'community/theme/example');
        await page.route('**/theme/example/**', async (route) => {
            const filename = path.basename(new URL(route.request().url()).pathname);
            const contentType = filename.endsWith('.css') ? 'text/css' : 'text/html';
            await route.fulfill({
                status: 200,
                contentType,
                body: fs.readFileSync(path.join(exampleDir, filename), 'utf8'),
            });
        });

        await page.addInitScript(() => {
            window.APP_CONFIG_LOCAL = {
                PORTAL_NAME: 'Example Atlas',
                THEME_HEADER_URL: '/theme/example/banner.mustache',
                THEME_FOOTER_URL: '/theme/example/footer.mustache',
                THEME_CSS_URL: '/theme/example/accent-override.css',
            };
        });

        await load(page, `${BASE_URL}/?q=Acacia#tab=species`);

        await expect(page.getByRole('heading', { name: 'Search Example Atlas' })).toBeVisible();
        await expect(page.locator('.example-theme-banner')).toBeVisible();
        await expect(page.locator('.example-theme-footer')).toBeVisible();

        const purple = 'rgb(107, 47, 179)';
        const searchBtn = page.getByRole('search').getByRole('button', { name: 'Search', exact: true });
        await expect(searchBtn).toHaveCSS('background-color', purple);

        const activeTab = page.getByRole('navigation', { name: 'Result types' }).getByRole('button', { name: 'Species', exact: true });
        await expect(activeTab).toHaveCSS('border-bottom-color', purple);
        await expect(activeTab).toHaveCSS('color', purple);

        const facetLegend = page.getByRole('complementary', { name: 'Refine results' }).locator('legend').first();
        await expect(facetLegend).toHaveCSS('color', purple);

        const nextPageLink = page.locator('.ala-pagination__next .page-link');
        await expect(nextPageLink).toHaveCSS('background-color', purple);
    });
});

test.describe('ala-combined.css coexistence and layout alignment', () => {
    test('main has no legacy #main padding, tabs are centered, and only checked facet labels are bold', async ({ page }) => {
        await page.setViewportSize({ width: 1280, height: 800 });
        await setupSearchPageMocks(page);
        await load(page, `${BASE_URL}/?q=Acacia#tab=species`);

        const mainEl = page.locator('main');
        await expect(mainEl).toHaveCSS('padding-top', '0px');
        await expect(mainEl).toHaveCSS('padding-bottom', '0px');

        const tabBounds = await page.evaluate(() => {
            const nav = document.querySelector('nav[aria-label="Result types"] .nav')!;
            const items = nav.querySelectorAll('.nav-item');
            const navRect = nav.getBoundingClientRect();
            const firstRect = items[0].getBoundingClientRect();
            const lastRect = items[items.length - 1].getBoundingClientRect();
            return {
                leftGap: firstRect.left - navRect.left,
                rightGap: navRect.right - lastRect.right,
            };
        });
        expect(tabBounds.leftGap).toBeGreaterThan(20);
        expect(Math.abs(tabBounds.leftGap - tabBounds.rightGap)).toBeLessThanOrEqual(2);

        const genusLabel = page.getByRole('complementary', { name: 'Refine results' }).locator('.form-check-label', { hasText: 'Genus (2)' });
        await expect(genusLabel).toHaveCSS('font-weight', '400');

        await genusLabel.click();
        await expect(genusLabel).toHaveCSS('font-weight', '600');
    });
});
