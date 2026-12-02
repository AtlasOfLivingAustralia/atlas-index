/*
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/.
 */

import {GenericViewProps} from '../../api/sources/model.ts';
import {articlesDefn} from './props/articlesDefn.tsx';
import {dataprojectsDefn} from './props/dataprojectsDefn.tsx';
import {datasetsDefn} from './props/datasetsDefn.tsx';
import {environmentallayersDefn} from './props/environmentallayersDefn.tsx';
import {regionslocalitiesDefn} from './props/regionslocalitiesDefn.tsx';
import {speciesDefn} from './props/speciesDefn.tsx';
import {specieslistDefn} from './props/specieslistDefn.tsx';

type SearchGroupType = {
    [key: string]: {
        label: string;
        fq: string;
        types: string[];
        defn: GenericViewProps;
    };
};

export const searchGroupsTemplate: SearchGroupType = {
    species: {
        label: 'Species',
        fq: 'idxtype:TAXON OR idxtype:COMMON',
        types: ['TAXON', 'COMMON'],
        defn: speciesDefn,
    },
    datasets: {
        label: 'Datasets',
        fq: 'idxtype:DATARESOURCE OR idxtype:DATAPROVIDER OR idxtype:INSTITUTION OR idxtype:COLLECTION',
        types: ['DATARESOURCE', 'DATAPROVIDER', 'INSTITUTION', 'COLLECTION'],
        defn: datasetsDefn,
    },
    specieslists: {
        label: 'Species lists',
        fq: 'idxtype:SPECIESLIST',
        types: ['SPECIESLIST'],
        defn: specieslistDefn,
    },
    projects: {
        label: 'Data projects',
        fq: 'idxtype:BIOCOLLECT OR idxtype:DIGIVOL',
        types: ['BIOCOLLECT', 'DIGIVOL'],
        defn: dataprojectsDefn,
    },
    layers: {
        label: 'Spatial layers',
        fq: 'idxtype:LAYER',
        types: ['LAYER'],
        defn: environmentallayersDefn,
    },
    locations: {
        label: 'Locations',
        fq: 'idxtype:REGION OR idxtype:LOCALITY',
        types: ['REGION', 'LOCALITY'],
        defn: regionslocalitiesDefn,
    },
    articles: {
        label: 'Help and general content',
        fq: 'idxtype:WORDPRESS OR idxtype:KNOWLEDGEBASE',
        types: ['WORDPRESS', 'KNOWLEDGEBASE'],
        defn: articlesDefn,
    },
};
