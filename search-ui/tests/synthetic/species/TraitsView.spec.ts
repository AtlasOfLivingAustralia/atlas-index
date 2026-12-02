import { test, expect } from '../../fixtures';
import { shouldSkip } from '../../mocks/liveConfig';
import { setupSpeciesPageMocks, load, speciesUrl, waitForContent, SPECIES_BIRD_FULL, SPECIES_PLANT_TRAITS } from './helpers';

// ---------------------------------------------------------------------------
// traitsView.tsx — branches not covered by acceptance.spec.ts's
// "Species page - Traits tab" describe block.
//
// 1. Network error fetching _count.json -> FlaggedAlert error message (distinct from the plain 404 "no data" case)
// 2. Network error fetching _summary.json -> FlaggedAlert error message
// ---------------------------------------------------------------------------

test.describe('TraitsView.tsx', () => {
    test('a network error fetching the traits count shows an error message', async ({ page }) => {
        test.skip(shouldSkip('traitsview-count-network-error'), 'Skipped via live-config.json skip list');
        await setupSpeciesPageMocks(page);
        await page.context().route('https://static.test.ala.org.au/taxon-traits/**_count.json', (route) => route.abort('failed'));

        await load(page, speciesUrl(SPECIES_PLANT_TRAITS.guid, 'tab=traits'));
        await waitForContent(page);

        await expect(page.locator('text=Error loading trait data.')).toBeVisible();
        await expect(page.locator('code', { hasText: 'Traits counts' })).toBeVisible();
    });

    test('a network error fetching the traits summary shows an error message', async ({ page }) => {
        test.skip(shouldSkip('traitsview-summary-network-error'), 'Skipped via live-config.json skip list');
        await setupSpeciesPageMocks(page);
        await page.context().route('https://static.test.ala.org.au/taxon-traits/**_summary.json', (route) => route.abort('failed'));

        await load(page, speciesUrl(SPECIES_PLANT_TRAITS.guid, 'tab=traits'));
        await waitForContent(page);

        await expect(page.locator('code', { hasText: 'Traits summary' })).toBeVisible();
    });

    test('a network error fetching list traits shows an error message', async ({ page }) => {
        test.skip(shouldSkip('traitsview-lists-network-error'), 'Skipped via live-config.json skip list');
        await setupSpeciesPageMocks(page);
        await page.context().route('https://static.test.ala.org.au/taxon-traits/lists/**.json', (route) => route.abort('failed'));

        await load(page, speciesUrl(SPECIES_PLANT_TRAITS.guid, 'tab=traits'));
        await waitForContent(page);

        await expect(page.locator('code', { hasText: 'List traits' })).toBeVisible();
    });

    test('an HTTP 500 fetching list traits shows an error message instead of no-data', async ({ page }) => {
        test.skip(shouldSkip('traitsview-lists-http-error'), 'Skipped via live-config.json skip list');
        await setupSpeciesPageMocks(page);
        await page.context().route('https://static.test.ala.org.au/taxon-traits/lists/**.json', (route) =>
            route.fulfill({ status: 500, contentType: 'text/plain', body: 'Internal Server Error' })
        );

        await load(page, speciesUrl(SPECIES_PLANT_TRAITS.guid, 'tab=traits'));
        await waitForContent(page);

        await expect(page.locator('code', { hasText: 'List traits' })).toBeVisible();
        await expect(page.locator('code', { hasText: 'HTTP 500' })).toBeVisible();
    });

    test('bird list traits still render when companion metadata fails to load', async ({ page }) => {
        test.skip(shouldSkip('traitsview-lists-metadata-error'), 'Skipped via live-config.json skip list');
        await setupSpeciesPageMocks(page);
        await page.context().route('https://static.test.ala.org.au/taxon-traits/lists/metadata/**.json', (route) =>
            route.fulfill({ status: 404, contentType: 'application/json', body: '{}' })
        );

        await load(page, speciesUrl(SPECIES_BIRD_FULL.guid, 'tab=traits'));
        await waitForContent(page);

        await expect(page.locator('tr[data-trait-key="Body_length_average"]')).toBeVisible();
        await expect(page.locator('tr[data-trait-key="Body_length_average"] td').nth(1)).toHaveText('37.5');
    });
});
