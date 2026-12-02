/*
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/.
 */

import {DownloadIcon, FlaggedAlert, InfoBox} from '@ala/common-ui';
import {faCircleInfo} from '@fortawesome/free-solid-svg-icons';
import React, {useEffect, useState} from 'react';
import {FormattedMessage, useIntl} from 'react-intl';
import listTraitSourcesConfig from '../../config/listTraitSources.json';
import FormatName from '../nameUtils/formatName.tsx';
import classes from './species.module.css';

interface MapViewProps {
    result?: Record<PropertyKey, string | number | any>,
    isMobile: boolean
}

interface ListTraitItem {
    key?: string;
    name: string;
    value: string;
}

interface ListTraitSection {
    dataResourceUid: string;
    title: string;
    reference: string;
    listUrl?: string;
    metadataId?: string;
    metadataUrl?: string;
    traits: ListTraitItem[];
}

interface FieldMetadata {
    Column_key?: string;
    Column_header?: string;
    Category?: string;
    Units?: string;
    Definition?: string;
    Field_codes?: string;
    Explanation_of_field_factor_codes?: string;
    Source_of_data?: string;
    Notes?: string;
    [key: string]: string | undefined;
}

interface ListTraitSourceMessage {
    id: string;
    defaultMessage: string;
}

interface ListTraitSourceConfig {
    aboutTitleId?: string;
    aboutTitle?: string;
    totalDatabaseTraits?: number;
    aboutReferenceUrl?: string;
    aboutParagraphs?: ListTraitSourceMessage[];
    downloadUrl?: string;
    downloadLabelId?: string;
    downloadLabel?: string;
}

const listTraitSources: Record<string, ListTraitSourceConfig> = listTraitSourcesConfig;

const SANS_SERIF_CIRCLE_INFO_PATH = 'M7 0a7 7 0 1 1 0 14A7 7 0 0 1 7 0ZM6 3v2h2V3H6Zm0 3v5h2V6H6Z';
const sansSerifCircleInfoIcon = {
    prefix: 'fas',
    iconName: 'circle-info',
    icon: [14, 14, [], '', SANS_SERIF_CIRCLE_INFO_PATH],
};

function TraitInfoIcon({title, className}: {title?: string; className?: string}) {
    return (
        <svg
            aria-hidden={title ? undefined : 'true'}
            role={title ? 'img' : undefined}
            focusable="false"
            className={className}
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 14 14"
        >
            {title && <title>{title}</title>}
            <path fill="currentColor" d={SANS_SERIF_CIRCLE_INFO_PATH} />
        </svg>
    );
}

// Expand/collapse icon from collecticons-lib (MIT)
function ExpandCollapseIcon({className}: {className?: string}) {
    return (
        <svg
            aria-hidden="true"
            focusable="false"
            className={className}
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 16 16"
        >
            <path
                fill="currentColor"
                d="M4.414,15.414L8,11.828L11.586,15.414L13,14L8,9L3,14L4.414,15.414ZM11.586,0.586L8,4.172L4.414,0.586L3,2L8,7L13,2L11.586,0.586Z"
            />
        </svg>
    );
}

function TraitsView({result, isMobile}: MapViewProps) {
    const intl = useIntl();
    const [traitsText, setTraitsText] = useState<string>('');
    const [traitsTaxon, setTraitsTaxon] = useState<string>('');
    const [hasMoreValues, setHasMoreValues] = useState(false);
    const [traits, setTraits] = useState<Record<PropertyKey, string | number | any>>({});
    const [loadingCounts, setLoadingCounts] = useState(false);
    const [errorMessageCounts, setErrorMessageCounts] = useState('');
    const [noAusTraitsData, setNoAusTraitsData] = useState(false);
    const [loadingSummary, setLoadingSummary] = useState(false);
    const [errorMessageSummary, setErrorMessageSummary] = useState('');

    const [listTraits, setListTraits] = useState<ListTraitSection[]>([]);
    const [listMetadata, setListMetadata] = useState<Record<string, Record<string, FieldMetadata>>>({});
    const [expandedTraitKeys, setExpandedTraitKeys] = useState<Record<string, boolean>>({});
    const [loadingLists, setLoadingLists] = useState(false);
    const [errorMessageLists, setErrorMessageLists] = useState('');
    const [noListTraitsData, setNoListTraitsData] = useState(false);

    const textStyle = {fontSize: isMobile ? '14px' : '16px', lineHeight: isMobile ? '20px' : '24px'}

    function getTraitsPath(source: string, ext: string): string {
        if (!result) return ''; // should never trigger

        // doubly encoded; once for the file name, once for the CDN/server that translates URL encoding to file name
        const lsidEncoded = encodeURIComponent(encodeURIComponent(result.guid));
        const last2 = lsidEncoded.substring(lsidEncoded.length - 2);
        return import.meta.env.VITE_TAXON_TRAITS_URL + '/' + source + '/' + last2 + '/' + lsidEncoded + ext;
    }

    function sanitizeFilename(name: string): string {
        return name.replace(/[/\\?%*:|"<>]/g, '_').trim();
    }

    useEffect(() => {
        if (!result?.guid) {
            return;
        }

        const controller = new AbortController();
        let cancelled = false;

        setLoadingCounts(true);
        setErrorMessageCounts('');
        setNoAusTraitsData(false);
        setTraitsText('');
        setTraitsTaxon('');

        const countUrl = getTraitsPath('austraits', '_count.json');
        fetch(countUrl, { signal: controller.signal }).then((response) => {
            if (cancelled) return null;
            if (!response.ok) {
                setNoAusTraitsData(true);
                return null;
            }
            return response.json();
        }).then((data) => {
            if (cancelled) return;
            if (data && data.length > 0) {
                setTraitsTaxon(data[0].taxon);
                setTraitsText(data[0].explanation);
            } else if (data !== null) {
                setNoAusTraitsData(true);
            }
        }).catch((error) => {
            if (cancelled || error?.name === 'AbortError') return;
            setErrorMessageCounts(
                'Traits counts - ' + error + ' - ' + countUrl
            );
        }).finally(() => {
            if (!cancelled) {
                setLoadingCounts(false);
            }
        });

        setLoadingSummary(true);
        setErrorMessageSummary('');
        setTraits({});
        setHasMoreValues(false);

        const summaryUrl = getTraitsPath('austraits', '_summary.json');
        fetch(summaryUrl, { signal: controller.signal }).then((response) => {
            if (cancelled || !response.ok) {
                return null;
            }
            return response.json();
        }).then((data) => {
            if (cancelled || !data) return;
            let hasMore = false;
            if (data?.categorical_traits) {
                data.categorical_traits.forEach((item: Record<string, any>) => {
                    if (item.trait_values.endsWith('*')) {
                        hasMore = true;
                    }
                });
                setHasMoreValues(hasMore);
                setTraits(data);
            }
        }).catch((error) => {
            if (cancelled || error?.name === 'AbortError') return;
            setErrorMessageSummary('Traits summary - ' + error + ' - ' + summaryUrl);
        }).finally(() => {
            if (!cancelled) {
                setLoadingSummary(false);
            }
        });

        setLoadingLists(true);
        setErrorMessageLists('');
        setNoListTraitsData(false);
        setListTraits([]);
        setListMetadata({});
        setExpandedTraitKeys({});

        const listsUrl = getTraitsPath('lists', '.json');
        (async () => {
            try {
                const response = await fetch(listsUrl, { signal: controller.signal });
                if (cancelled) return;
                if (response.status === 404) {
                    setNoListTraitsData(true);
                    return;
                }
                if (!response.ok) {
                    throw new Error('HTTP ' + response.status);
                }
                const data = await response.json();
                if (cancelled) return;
                if (Array.isArray(data) && data.length > 0) {
                    const metadataIds = Array.from(new Set(
                        data.map((s: ListTraitSection) => s.metadataId).filter((id): id is string => Boolean(id))
                    ));
                    const metadataEntries = await Promise.all(
                        metadataIds.map(async (metadataId): Promise<[string, Record<string, FieldMetadata> | null]> => {
                            const metaUrl = import.meta.env.VITE_TAXON_TRAITS_URL + '/lists/metadata/' + encodeURIComponent(metadataId) + '.json';
                            try {
                                const res = await fetch(metaUrl, { signal: controller.signal });
                                if (cancelled || !res.ok) {
                                    return [metadataId, null];
                                }
                                const metaData = await res.json();
                                return [metadataId, metaData && typeof metaData === 'object' ? metaData : null];
                            } catch (metaError) {
                                if (!cancelled && (metaError as Error)?.name !== 'AbortError') {
                                    console.warn('Failed to load trait field metadata:', metaUrl, metaError);
                                }
                                return [metadataId, null];
                            }
                        })
                    );
                    if (cancelled) return;
                    const loadedMetadata: Record<string, Record<string, FieldMetadata>> = {};
                    metadataEntries.forEach(([metadataId, metaData]) => {
                        if (metaData) {
                            loadedMetadata[metadataId] = metaData;
                        }
                    });
                    setListMetadata(loadedMetadata);
                    setListTraits(data);
                } else if (data !== null) {
                    setNoListTraitsData(true);
                }
            } catch (error) {
                if (cancelled || (error as Error)?.name === 'AbortError') return;
                setErrorMessageLists('List traits - ' + error + ' - ' + listsUrl);
            } finally {
                if (!cancelled) {
                    setLoadingLists(false);
                }
            }
        })();

        return () => {
            cancelled = true;
            controller.abort();
        };
    }, [result]);

    function explanation(txt: string, taxon: string) {
        const taxonName = <FormatName name={taxon} rankId={result?.rankID}/>;
        const doiLink = txt.match(/(doi.org[^ ]*)/g)?.map((doi, index) => (
            <a className={classes.speciesLink} key={index} target="_blank" href={`https://${doi}`}>
                {doi}
            </a>
        ));

        return (
            <span className={classes.traitsExplanation}>
                {txt.split(taxon).map((part, index, parts) => (
                    <React.Fragment key={index}>
                        {part.split(/(doi.org[^ ]*)/g).map((text, textIndex) => (
                            <React.Fragment key={textIndex}>
                                {text.match(/doi.org/) ? doiLink : text}
                            </React.Fragment>
                        ))}
                        {index < parts.length - 1 && taxonName}
                    </React.Fragment>
                ))}
            </span>
        );
    }

    function hasTraitDetails(meta?: FieldMetadata): boolean {
        return Boolean(
            meta?.Definition ||
            meta?.Field_codes ||
            meta?.Explanation_of_field_factor_codes ||
            meta?.Source_of_data ||
            meta?.Notes
        );
    }

    function isBinaryField(fieldCodes?: string): boolean {
        if (!fieldCodes) return false;
        const codes = fieldCodes.split('/').map((c) => c.trim());
        return codes.includes('1') && codes.includes('0') && !codes.includes('2');
    }

    function formatListTraitValue(value: string, meta?: FieldMetadata): string {
        const trimmed = value.trim();
        if (isBinaryField(meta?.Field_codes)) {
            if (trimmed === '1') return 'Yes (1)';
            if (trimmed === '0') return 'No (0)';
        }
        const units = meta?.Units?.trim();
        const isMissingCode = /^(na|nav)$/i.test(trimmed);
        return units && !isMissingCode ? `${value} ${units}` : value;
    }

    function renderReferenceText(reference: string) {
        const urlRegex = /(https?:\/\/[^\s]+)/g;
        return reference.split(urlRegex).map((part, index) => {
            if (part.match(/^https?:\/\//)) {
                const trimmedUrl = part.replace(/[.,;)]+$/, '');
                const trailing = part.slice(trimmedUrl.length);
                return (
                    <React.Fragment key={index}>
                        <a className={classes.speciesLink} href={trimmedUrl} target="_blank" rel="noreferrer">
                            {trimmedUrl}
                        </a>
                        {trailing}
                    </React.Fragment>
                );
            }
            return <React.Fragment key={index}>{part}</React.Fragment>;
        });
    }

    const hasAusTraits = Boolean(
        traitsText ||
        traits?.categorical_traits?.length > 0 ||
        traits?.numeric_traits?.length > 0
    );
    const hasListTraits = listTraits.length > 0;
    const isLoadingInitial = (loadingCounts || loadingLists) && !hasAusTraits && !hasListTraits;
    const showNoData =
        !loadingCounts &&
        !loadingSummary &&
        !loadingLists &&
        !hasAusTraits &&
        !hasListTraits &&
        noAusTraitsData &&
        noListTraitsData &&
        !errorMessageCounts &&
        !errorMessageSummary &&
        !errorMessageLists;

    return <>
        <div className={classes.traitsSectionText}>
            {isLoadingInitial &&
                <div className={`${classes.traitsColumns} ${classes.traitsSummary} placeholder-glow`}
                     role="status" aria-label="Loading trait explanation">
                    <div className={`${classes.traitsFlexibleColumn} ${classes.traitsExplanation} ${classes.traitsSkeletonLines}`}
                         aria-hidden="true">
                        <span className="placeholder col-12"/>
                        <span className="placeholder col-12"/>
                        <span className="placeholder col-8"/>
                    </div>
                    {!isMobile && <div className={classes.traitsFixedColumn} aria-hidden="true"/>}
                </div>
            }
            {errorMessageCounts && (
                <FlaggedAlert
                    content={<>
                        <b>Error loading trait data.</b>
                        <p>
                            Report this error by clicking on the{' '}
                            <b>Need Help?</b> button on the right
                            edge of the screen.
                        </p>
                        <code>{errorMessageCounts}</code>
                    </>}
                />
            )}
            {errorMessageSummary &&
                <FlaggedAlert
                    content={<>
                        <b>Error loading trait data.</b>
                        <p>
                            Report this error by clicking on the{' '}
                            <b>Need Help?</b> button on the right
                            edge of the screen.
                        </p>
                        <code>{errorMessageSummary}</code>
                    </>}
                />
            }
            {errorMessageLists &&
                <FlaggedAlert
                    content={<>
                        <b>Error loading trait data.</b>
                        <p>
                            Report this error by clicking on the{' '}
                            <b>Need Help?</b> button on the right
                            edge of the screen.
                        </p>
                        <code>{errorMessageLists}</code>
                    </>}
                />
            }
            {showNoData && (
                <div className={classes.traitsSummary} style={textStyle}>
                    There is currently no trait data available for{' '}
                    {result?.name ? <FormatName name={result.name} rankId={result?.rankID}/> : 'this taxon'}.
                </div>
            )}
            {hasAusTraits && <>
                <h1 className={classes.traitsTitle}>AusTraits</h1>
                <div className={classes.traitsColumns}>
                    <div className={isMobile ? "" : classes.traitsFlexibleColumn}>
                        <InfoBox size={isMobile ? 14 : 16} lineHeight={isMobile ? 20 : 24} icon={faCircleInfo}
                                 title="About AusTraits"
                                 content={<>
                                     <p style={{ margin: 0 }}>
                                         <a className={classes.speciesLink} style={textStyle}
                                            href={import.meta.env.VITE_AUSTRAITS_HOME} target="_blank">
                                             AusTraits
                                         </a>
                                         {' '}is an open-source, harmonised database of
                                         Australian plant trait data, sourced
                                         from individual researchers, government
                                         entities (e.g. herbaria) or NGOs across
                                         Australia. Traits vary in scope from
                                         morphological attributes (e.g. leaf area,
                                         seed mass, plant height) to ecological
                                         attributes (e.g. fire response, flowering
                                         time, pollinators) and physiological
                                         measures of performance (e.g. photosynthetic
                                         gas exchange, water-use efficiency).
                                     </p>
                                 </>
                                 }/>
                    </div>
                    <div className={isMobile ? "" : `${classes.traitsFixedColumn} d-flex align-items-start justify-content-end`}>
                        <img
                            src={import.meta.env.VITE_APP_AUSTRAITS_LOGO}
                            alt="Austraits logo"
                            className={classes.traitsLogo}
                        />
                    </div>
                </div>
                {traitsText && <>
                    <div className={`${classes.traitsColumns} ${classes.traitsSummary}`}>
                        <div className={isMobile ? "" : classes.traitsFlexibleColumn}>
                            {explanation(traitsText, traitsTaxon)}
                        </div>
                        {(traits?.categorical_traits?.length > 0 || traits?.numeric_traits?.length > 0) && (
                            <div className={isMobile ? "" : `${classes.traitsFixedColumn} d-flex align-items-start justify-content-end`}>
                                <button className={`btn ala-btn-primary ${classes.traitsDownloadButton}`}
                                        onClick={() => {
                                            const csvUrl = getTraitsPath('austraits', '_data.csv');
                                            const filename = sanitizeFilename(result?.name || 'traits') + '.csv';
                                            fetch(csvUrl).then((response) => {
                                                if (!response.ok) throw new Error('HTTP ' + response.status);
                                                return response.blob();
                                            }).then((blob) => {
                                                const url = URL.createObjectURL(blob);
                                                const a = document.createElement('a');
                                                a.href = url;
                                                a.download = filename;
                                                document.body.appendChild(a);
                                                a.click();
                                                document.body.removeChild(a);
                                                URL.revokeObjectURL(url);
                                            }).catch(() => {
                                                alert('Download failed');
                                            });
                                        }}>
                                    Download full CSV
                                    <DownloadIcon size="14" className={classes.traitsDownloadIcon}/>
                                </button>
                            </div>
                        )}
                    </div>
                </>}

                {loadingSummary && (
                    <div className="placeholder-glow" role="status" aria-label="Loading trait tables">
                        <div className={classes.traitsSectionTitle} aria-hidden="true">
                            <span className="placeholder col-4"/>
                        </div>
                        <div className={classes.traitsSkeletonTable} aria-hidden="true">
                            {[0, 1, 2, 3].map(row => (
                                <div key={row}>
                                    <span className="placeholder col-4"/>
                                    <span className="placeholder col-5"/>
                                </div>
                            ))}
                        </div>
                    </div>
                )}
                {traits?.categorical_traits?.length > 0 && <>
                    <h2 className={classes.traitsSectionTitle}>
                        Categorical Traits
                    </h2>
                    {hasMoreValues && <>
                        <span className={classes.traitsFootnote}>
                            * Data sources in AusTraits report
                            multiple values for this trait,
                            suggesting variation across the taxon's
                            range and life stages. Please download
                            the raw data with information about the
                            context of data collection to assess
                            whether they are relevant to your
                            project.
                        </span>
                    </>}
                    <div className="table-responsive" tabIndex={0} role="region" aria-label="Categorical traits">
                    <table className="table table-striped" style={textStyle}>
                        <thead>
                        <tr>
                            <th>Trait Name</th>
                            <th>Trait Value</th>
                        </tr>
                        </thead>
                        <tbody>
                        {traits?.categorical_traits.map((item: Record<string, any>, idx: number) =>
                            <tr key={idx}>
                                <td>
                                    <a className={classes.speciesLink} style={textStyle} href={item.definition}>
                                        {item.trait_name}
                                    </a>
                                </td>
                                <td>{item.trait_values}</td>
                            </tr>
                        )}
                        </tbody>
                    </table>
                    </div>
                </>}
                {traits?.numeric_traits?.length > 0 && <>
                    <h2 className={classes.traitsSectionTitle}>
                        Numerical Traits
                    </h2>
                    <div className="table-responsive" tabIndex={0} role="region" aria-label="Numerical traits">
                    <table className="table table-striped" style={textStyle}>
                        <thead>
                        <tr>
                            <th>Trait Name</th>
                            <th className="text-end">Min</th>
                            <th className="text-end">Mean</th>
                            <th className="text-end">Max</th>
                            <th className="text-end">Unit</th>
                        </tr>
                        </thead>
                        <tbody>
                        {traits?.numeric_traits.map((item: Record<string, any>, idx: number) =>
                            <tr key={idx}>
                                <td>
                                    <a className={classes.speciesLink} style={textStyle}
                                        href={item.definition}>
                                        {item.trait_name}
                                    </a>
                                </td>
                                <td className="text-end">
                                    {item.min}
                                </td>
                                <td className="text-end">
                                    {item.mean}
                                </td>
                                <td className="text-end">
                                    {item.max}
                                </td>
                                <td className="text-end">
                                    {item.unit}
                                </td>
                            </tr>
                        )}
                        </tbody>
                    </table>
                    </div>
                </>}
                <div className={classes.traitsCitation}>
                    <p className="fw-bold">
                        How to cite AusTraits data
                    </p>
                    <p>
                        Falster, Gallagher et al (2021) AusTraits, a
                        curated plant trait database for the Australian
                        flora. Scientific Data 8: 254,{' '}
                        <a className={classes.speciesLink}
                            href="https://doi.org/10.1038/s41597-021-01006-6" target="_blank">
                            https://doi.org/10.1038/s41597-021-01006-6
                        </a>{' '}
                        - followed by the ALA url and access date. For
                        more information about citing information on the
                        ALA, see -{' '}
                        <a className={classes.speciesLink}
                            href={import.meta.env.VITE_CITE_URL} target="_blank">
                            Citing the ALA
                        </a>.
                    </p>
                </div>
            </>}
            {hasListTraits && listTraits.map((section, sectionIdx) => {
                const metaMap = section.metadataId ? (listMetadata[section.metadataId] || {}) : {};
                const groupedTraits: { category: string; items: ListTraitItem[] }[] = [];
                const categoryIndex = new Map<string, number>();

                (section.traits || []).forEach((item) => {
                    const meta = item.key ? metaMap[item.key] : undefined;
                    const category = meta?.Category || '';
                    if (!categoryIndex.has(category)) {
                        categoryIndex.set(category, groupedTraits.length);
                        groupedTraits.push({ category, items: [] });
                    }
                    groupedTraits[categoryIndex.get(category)!].items.push(item);
                });

                const hasCategories = groupedTraits.some((g) => g.category !== '');
                const sourceConfig = listTraitSources[section.dataResourceUid];
                const totalCount = (section.traits || []).length;
                const populatedCount = (section.traits || []).filter(
                    (t) => t.value && !/^(na|nav)$/i.test(t.value.trim())
                ).length;
                const furtherCount = sourceConfig?.totalDatabaseTraits
                    ? Math.max(0, sourceConfig.totalDatabaseTraits - populatedCount)
                    : 0;
                const hasAbout = Boolean(sourceConfig?.aboutParagraphs?.length);
                const hasDownload = Boolean(sourceConfig?.downloadUrl);
                const expandableRowKeys = (section.traits || [])
                    .filter((item) => hasTraitDetails(item.key ? metaMap[item.key] : undefined))
                    .map((item) => `${section.dataResourceUid || sectionIdx}:${item.key || item.name}`);
                const allExpanded = expandableRowKeys.length > 0 && expandableRowKeys.every((k) => Boolean(expandedTraitKeys[k]));
                const toggleAllButton = expandableRowKeys.length > 0 ? (
                    <button
                        type="button"
                        className={`btn btn-link p-0 ${classes.traitsToggleAllButton}`}
                        aria-expanded={allExpanded}
                        onClick={() => setExpandedTraitKeys((prev) => {
                            const next = {...prev};
                            const target = !allExpanded;
                            expandableRowKeys.forEach((k) => {
                                next[k] = target;
                            });
                            return next;
                        })}
                    >
                        <ExpandCollapseIcon className={classes.traitsExpandCollapseIcon} />
                        {allExpanded ? 'Hide all trait details' : 'Show all trait details'}
                        <TraitInfoIcon className={classes.traitsInfoIcon} />
                    </button>
                ) : null;

                return (
                <div key={section.dataResourceUid || sectionIdx}>
                    {(hasAusTraits || sectionIdx > 0) && (
                        <hr style={{
                            marginTop: isMobile ? '20px' : '40px',
                            marginBottom: isMobile ? '15px' : '40px'
                        }}/>
                    )}
                    <h1 className={classes.traitsTitle}>{section.title}</h1>
                    {(hasAbout || hasDownload) && (
                        <div className={classes.traitsColumns}>
                            {hasAbout && (
                                <div className={isMobile ? "" : classes.traitsFlexibleColumn}>
                                    <InfoBox
                                        size={isMobile ? 14 : 16}
                                        lineHeight={isMobile ? 20 : 24}
                                        icon={sansSerifCircleInfoIcon}
                                        title={intl.formatMessage({
                                            id: sourceConfig.aboutTitleId || 'traits.list.aboutTitle',
                                            defaultMessage: sourceConfig.aboutTitle || 'About this dataset',
                                        })}
                                        content={<>
                                            {sourceConfig.aboutParagraphs!.map((paragraph, pIdx) => (
                                                <p
                                                    key={paragraph.id || pIdx}
                                                    style={{ margin: pIdx === 0 ? 0 : '12px 0 0 0' }}
                                                >
                                                    <FormattedMessage
                                                        id={paragraph.id}
                                                        defaultMessage={paragraph.defaultMessage}
                                                        values={{
                                                            populatedCount,
                                                            furtherCount,
                                                            totalCount,
                                                            taxon: result?.name
                                                                ? <FormatName name={result.name} rankId={result?.rankID} />
                                                                : 'this taxon',
                                                            referenceUrl: sourceConfig.aboutReferenceUrl || '',
                                                            infoIcon: <TraitInfoIcon className={classes.traitsInfoIcon} title="info" />,
                                                            em: (chunks) => <em>{chunks}</em>,
                                                            a: (chunks) => sourceConfig.aboutReferenceUrl ? (
                                                                <a
                                                                    className={classes.speciesLink}
                                                                    style={textStyle}
                                                                    href={sourceConfig.aboutReferenceUrl}
                                                                    target="_blank"
                                                                    rel="noreferrer"
                                                                >
                                                                    {chunks}
                                                                </a>
                                                            ) : <>{chunks}</>,
                                                        }}
                                                    />
                                                </p>
                                            ))}
                                        </>}
                                    />
                                </div>
                            )}
                            {hasDownload && (
                                <div className={isMobile ? "" : `${classes.traitsFixedColumn} d-flex align-items-start justify-content-end`}>
                                    <a
                                        className={`btn ala-btn-primary ${classes.traitsDownloadButton}`}
                                        href={sourceConfig.downloadUrl}
                                        target="_blank"
                                        rel="noreferrer"
                                    >
                                        {intl.formatMessage({
                                            id: sourceConfig.downloadLabelId || 'traits.list.downloadFromSource',
                                            defaultMessage: sourceConfig.downloadLabel || 'Download from source',
                                        })}
                                        <DownloadIcon size="14" className={classes.traitsDownloadIcon}/>
                                    </a>
                                </div>
                            )}
                        </div>
                    )}
                    {!(hasCategories && groupedTraits[0]?.category) && toggleAllButton && (
                        <div className={classes.traitsToggleAllBar}>
                            {toggleAllButton}
                        </div>
                    )}
                    {groupedTraits.map((group, groupIdx) => (
                        <React.Fragment key={group.category || groupIdx}>
                            {hasCategories && group.category && (
                                groupIdx === 0 && toggleAllButton ? (
                                    <div className={classes.traitsFirstSectionHeader}>
                                        <h2 className={classes.traitsSectionTitle}>{group.category}</h2>
                                        {toggleAllButton}
                                    </div>
                                ) : (
                                    <h2 className={classes.traitsSectionTitle}>{group.category}</h2>
                                )
                            )}
                            <div className="table-responsive" tabIndex={0} role="region" aria-label={group.category || section.title}>
                                <table className={`table table-striped ${classes.traitsListTable}`} style={textStyle}>
                                    <thead>
                                    <tr>
                                        <th>Trait Name</th>
                                        <th>Trait Value</th>
                                    </tr>
                                    </thead>
                                    <tbody>
                                    {group.items.map((item, idx) => {
                                        const traitKey = item.key || item.name;
                                        const meta = item.key ? metaMap[item.key] : undefined;
                                        const hasDetails = hasTraitDetails(meta);
                                        const rowKey = `${section.dataResourceUid || sectionIdx}:${traitKey}`;
                                        const isExpanded = Boolean(expandedTraitKeys[rowKey]);

                                        return (
                                            <React.Fragment key={traitKey || idx}>
                                                <tr data-trait-key={traitKey}>
                                                    <td>
                                                        <span>{item.name}</span>
                                                        {hasDetails && (
                                                            <button
                                                                type="button"
                                                                className={`btn btn-link p-0 ms-2 align-baseline ${classes.traitsInfoButton}`}
                                                                aria-expanded={isExpanded}
                                                                aria-label={`Details for ${item.name}`}
                                                                onClick={() => setExpandedTraitKeys((prev) => ({
                                                                    ...prev,
                                                                    [rowKey]: !prev[rowKey],
                                                                }))}
                                                            >
                                                                <TraitInfoIcon className={classes.traitsInfoIcon} />
                                                            </button>
                                                        )}
                                                    </td>
                                                    <td>
                                                        {formatListTraitValue(item.value, meta)}
                                                    </td>
                                                </tr>
                                                {hasDetails && isExpanded && (
                                                    <tr className="table-light" data-trait-details={traitKey}>
                                                        <td colSpan={2} style={{ fontSize: isMobile ? '13px' : '14px' }}>
                                                            {meta?.Definition && <div><strong>Definition:</strong> {meta.Definition}</div>}
                                                            {meta?.Field_codes && <div><strong>Field codes:</strong> {meta.Field_codes}</div>}
                                                            {meta?.Explanation_of_field_factor_codes && (
                                                                <div><strong>Code explanation:</strong> {meta.Explanation_of_field_factor_codes}</div>
                                                            )}
                                                            {meta?.Source_of_data && <div><strong>Source:</strong> {meta.Source_of_data}</div>}
                                                            {meta?.Notes && <div><strong>Notes:</strong> {meta.Notes}</div>}
                                                        </td>
                                                    </tr>
                                                )}
                                            </React.Fragment>
                                        );
                                    })}
                                    </tbody>
                                </table>
                            </div>
                        </React.Fragment>
                    ))}
                    <div className={classes.traitsCitation}>
                        <p className="fw-bold">
                            Reference
                        </p>
                        {section.reference && (
                            <p style={{ whiteSpace: 'pre-line' }}>{renderReferenceText(section.reference)}</p>
                        )}
                        <p>
                            {section.listUrl && (
                                <>
                                    Source:{' '}
                                    <a className={classes.speciesLink} href={section.listUrl} target="_blank" rel="noreferrer">
                                        {section.listUrl}
                                    </a>.{' '}
                                </>
                            )}
                            {section.metadataUrl && (
                                <>
                                    Field metadata:{' '}
                                    <a className={classes.speciesLink} href={section.metadataUrl} target="_blank" rel="noreferrer">
                                        {section.metadataUrl}
                                    </a>.{' '}
                                </>
                            )}
                            For more information about citing information on the ALA, see -{' '}
                            <a className={classes.speciesLink}
                                href={import.meta.env.VITE_CITE_URL} target="_blank">
                                Citing the ALA
                            </a>.
                        </p>
                    </div>
                </div>
                );
            })}
        </div>
    </>;
}

export default TraitsView;
