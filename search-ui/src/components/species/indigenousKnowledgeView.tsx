/*
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/.
 */

import {InfoBox} from '@ala/common-ui';
import {useIntl} from 'react-intl';
import {faCircleInfo} from '@fortawesome/free-solid-svg-icons';
import collabImage from '../../image/open-to-collaborate.svg';
import classes from './species.module.css';

interface IndigenousKnowledgeViewProps {
    result?: Record<PropertyKey, string | number | any>,
    isMobile: boolean,
}

const encyclopaediaLinks = [
    {title: 'Kamilaroi Plant and Animal Encyclopaedia', url: 'https://profiles.ala.org.au/opus/kamilaroi'},
    {title: 'Noongar Boodjar Plants and Animals', url: 'https://profiles.ala.org.au/opus/noongar'},
    {title: 'South East Arnhem Land Plants and Animals', url: 'https://profiles.ala.org.au/opus/southeastarnhemland'},
];

function IndigenousKnowledgeView({result, isMobile}: IndigenousKnowledgeViewProps) {
    const intl = useIntl();

    const indigenousNames = (result?.vernacularData ?? [])
        .filter((item: any) => item.status?.toLowerCase() === 'traditionalknowledge')
        .sort((a: any, b: any) => a.name.localeCompare(b.name));

    const lineHeight = isMobile ? 20 : 24;
    const spacing = isMobile ? '15px' : '30px';
    const textStyle = {fontSize: isMobile ? '14px' : '16px', lineHeight: lineHeight + 'px'};

    return <div>
        <h2 id="indigenous-names-heading" className={classes.indigenousTitle}>
            Indigenous names
        </h2>
        {indigenousNames.length === 0 ? (
            <p style={textStyle}>Indigenous names have not yet been shared with ALA.</p>
        ) : (<>
        <InfoBox
            size={isMobile ? 14 : 16}
            lineHeight={lineHeight}
            icon={faCircleInfo}
            title="About indigenous names"
            content={<>
                The links from the Indigenous name provide more information about{' '}
                <a href="https://www.ala.org.au/indigenous-ecological-knowledge/"
                   style={{color: '#003A70', textDecoration: 'underline'}}>
                    Indigenous Ecological Knowledge (IEK)
                </a>{' '}
                relating to the species. The link from language group links to the
                Australian Institute of Aboriginal and Torres Strait Islander Studies (
                <a href="https://aiatsis.gov.au" target="_blank"
                   style={{color: '#003A70', textDecoration: 'underline'}}>
                    AIATSIS
                </a>) information about the language.
            </>}
        />
        <table className="table table-striped align-middle"
               style={{...textStyle, marginTop: spacing}}>
            <thead>
            <tr>
                <th style={{width: '46%'}}>Name</th>
                <th>Language group</th>
            </tr>
            </thead>
            <tbody>
            {indigenousNames.map((item: any, idx: any) =>
                <tr key={idx}>
                    <td>
                        {item?.source ? (
                            <a href={item?.source}
                               style={{color: '#003A70', textDecoration: 'underline'}}>{item?.name}</a>
                        ) : (
                            <span>{item.name}</span>
                        )}
                        {item.nameAccordingTo && (<>
                            <div style={{height: '10px'}}/>
                            <span style={{fontStyle: 'italic'}}>According to:{' '}{item.nameAccordingTo}</span>
                        </>)}
                        {item.namePublishedIn && (<>
                            <div style={{height: '10px'}}/>
                            <span style={{fontStyle: 'italic'}}>Published in:{' '}{item.namePublishedIn}</span>
                        </>)}
                    </td>
                    <td>
                        {item?.languageURL ? (
                            <a href={item?.languageURL} style={{color: '#003A70', textDecoration: 'underline'}}>
                                {item?.languageName || item?.language}</a>
                        ) : (
                            <span>{item?.languageName || item?.language}</span>
                        )}
                    </td>
                </tr>
            )}
            </tbody>
        </table>
        </>)}

        <hr className={classes.hrColour} style={{marginTop: spacing, marginBottom: spacing}}/>
        <h2 className={classes.indigenousTitle}>Encyclopaedias in ALA</h2>
        <div className="d-flex flex-wrap" style={{rowGap: isMobile ? 15 : 30, columnGap: isMobile ? 20 : 40}}>
            {encyclopaediaLinks.map(({title, url}) => (
                <a key={url} className={`btn ala-btn-primary ala-btn-large ${classes.encyclopaediaLink}`}
                   href={url} target="_blank" style={{width: isMobile ? '100%' : ''}}>
                    {title}
                </a>
            ))}
        </div>
        <hr className={classes.hrColour} style={{marginTop: spacing, marginBottom: spacing}}/>
        <h2 className={classes.indigenousTitle}>
            {intl.formatMessage({
                id: 'iek.collaborate.title',
                defaultMessage: 'Open to collaborate',
            })}
        </h2>
        <div className="d-flex" style={{ flexDirection: isMobile ? 'column' : 'row', gap: isMobile ? 15 : 30 }}>
            <img className={classes.collabImage} src={collabImage} />
            <div className="d-flex flex-wrap" style={{columnGap: isMobile ? 20 : 40}}>
                <p style={textStyle}>
                    {intl.formatMessage({
                        id: 'iek.collaborate.message',
                        defaultMessage: 'Our institution is committed to the development of new modes of collaboration, engagement, and partnership with Indigenous Peoples for the care and stewardship of past and future heritage collections.',
                    })}
                </p>
                <p style={textStyle}>
                    {intl.formatMessage({
                        id: 'iek.collaborate.moreInfo',
                        defaultMessage: 'For more information about this Notice and Local Contexts, visit <contextLink>localcontexts.org</contextLink>.',
                    }, {
                        contextLink: (chunks) => (<a
                            href="https://localcontexts.org/"
                            target="_blank"
                            style={{color: '#003A70', textDecoration: 'underline'}}>
                            {chunks}
                        </a>),
                    })}
                </p>
            </div>
        </div>
    </div>;
}

export default IndigenousKnowledgeView;
