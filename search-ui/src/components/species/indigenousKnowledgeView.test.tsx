/*
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/.
 */

// @ala/common-ui has no CJS "require" export condition, so it is mocked out here.
jest.mock('@ala/common-ui', () => ({
    __esModule: true,
    InfoBox: ({title, content}: {title: string; content?: React.ReactNode}) => (
        <div>
            <span>{title}</span>
            <div>{content}</div>
        </div>
    ),
}), {virtual: true});

import React, { PropsWithChildren } from 'react';
import {render, screen, within} from '@testing-library/react';
import '@testing-library/jest-dom';
import IndigenousKnowledgeView from './indigenousKnowledgeView.tsx';
import { IntlProvider } from 'react-intl';
import messages_en from '../../translations/en.json';

const Intl = ({children}: PropsWithChildren) => <IntlProvider locale='en' messages={messages_en}>{children}</IntlProvider>

describe('IndigenousKnowledgeView', () => {
    it('lists only indigenous names, sorted, with language group links', () => {
        const result = {
            vernacularData: [
                {name: 'Waitj', status: 'traditionalKnowledge', languageName: 'Noongar', languageURL: 'https://aiatsis.gov.au/languages/nys'},
                {name: 'Emu', status: 'preferred'},
                {name: 'Dhinawan', status: 'traditionalKnowledge', language: 'D23'},
            ],
        };
        render(
            <Intl>
                <IndigenousKnowledgeView result={result} isMobile={false}/>
            </Intl>
        );

        const rows = screen.getAllByRole('row').slice(1);
        expect(rows.map(row => within(row).getAllByRole('cell')[0].textContent)).toEqual(['Dhinawan', 'Waitj']);
        expect(screen.getByRole('link', {name: 'Noongar'})).toHaveAttribute('href', 'https://aiatsis.gov.au/languages/nys');
        expect(screen.getByText('D23').tagName).toBe('SPAN');
    });

    it('shows a names empty state when a species has no indigenous names', () => {
        render(
            <Intl>
                <IndigenousKnowledgeView result={{vernacularData: [{name: 'Emu', status: 'preferred'}]}} isMobile={false}/>
            </Intl>
        );

        expect(screen.getByText('Indigenous names have not yet been shared with ALA.')).toBeInTheDocument();
        expect(screen.queryByRole('table')).not.toBeInTheDocument();
    });

    it('does not fetch encyclopaedia metadata even when an indigenous name links to Profiles', () => {
        const originalFetch = global.fetch;
        const fetch = jest.fn();
        global.fetch = fetch;
        const result = {
            vernacularData: [
                {name: 'Waitj', status: 'traditionalKnowledge', source: 'https://profiles.ala.org.au/opus/noongar/profile/Waitj'},
            ],
        };
        try {
            render(
                <Intl>
                    <IndigenousKnowledgeView result={result} isMobile={false}/>
                </Intl>
            );

            expect(fetch).not.toHaveBeenCalled();
        } finally {
            global.fetch = originalFetch;
        }
    });

    it('always renders the open to collaborate section', () => {
        render(
            <Intl>
                <IndigenousKnowledgeView isMobile={false}/>
            </Intl>
        );

        expect(screen.getByText('Open to collaborate')).toBeInTheDocument();
        expect(screen.getByTestId('collab-image')).toBeInTheDocument();
    });
});
