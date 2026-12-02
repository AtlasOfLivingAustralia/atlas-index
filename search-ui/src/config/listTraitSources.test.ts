/*
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/.
 */

import listTraitSources from './listTraitSources.json';
import messagesEn from '../translations/en.json';

describe('listTraitSources.json i18n keys', () => {
    const translations = messagesEn as Record<string, string>;

    it('every configured message ID exists in en.json', () => {
        Object.entries(listTraitSources).forEach(([sourceId, config]) => {
            const ids: string[] = [];
            if (config.aboutTitleId) ids.push(config.aboutTitleId);
            if (config.downloadLabelId) ids.push(config.downloadLabelId);
            if (config.aboutParagraphIds) ids.push(...config.aboutParagraphIds);

            ids.forEach((id) => {
                expect(translations[id]).toBeDefined();
                expect(translations[id].trim().length).toBeGreaterThan(0);
            });
            expect(sourceId.trim().length).toBeGreaterThan(0);
        });
    });
});
