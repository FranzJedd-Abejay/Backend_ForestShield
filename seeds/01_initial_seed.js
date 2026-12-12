'use strict';

/**
 * @file seeds/01_initial_seed.js
 * @framework Knex.js
 * @layer Seed
 * @description Seeds normalized lookup data and representative ForestShield records.
 * @signature exports.seed(knex) / knex.transaction(...)
 * @relationships
 *   - `bcrypt`: Hashes demo passwords.
 *   - `../src/config/constants`: Provides shared domain codes.
 *   - `../src/config/env`: Provides validated runtime environment configuration.
 *   - `roles / categories / severities / incident_statuses / locations`: Provide normalized references.
 */

const bcrypt = require('bcrypt'); // Hashes demo passwords.
const { CATEGORIES, ROLES, SEVERITIES, STATUSES, UPDATE_TYPES } = require('../src/config/constants'); // Provides shared domain constants.
const env = require('../src/config/env'); // Provides validated runtime environment configuration.

const DEMO_PASSWORD = 'ForestShieldDemo!2026';
const LOOKUP_IDS = Object.freeze({
  roles: {
    [ROLES.REPORTER]: '50000000-0000-4000-8000-000000000001',
    [ROLES.ADMIN]: '50000000-0000-4000-8000-000000000002',
    [ROLES.FIELD_PERSONNEL]: '50000000-0000-4000-8000-000000000003',
  },
  categories: {
    [CATEGORIES.TREE_CUTTING]: '51000000-0000-4000-8000-000000000001',
    [CATEGORIES.WASTE_DUMPING]: '51000000-0000-4000-8000-000000000002',
    [CATEGORIES.FALLEN_TREE]: '51000000-0000-4000-8000-000000000003',
    [CATEGORIES.FIRE_HAZARD]: '51000000-0000-4000-8000-000000000004',
  },
  severities: {
    [SEVERITIES.LOW]: '52000000-0000-4000-8000-000000000001',
    [SEVERITIES.MEDIUM]: '52000000-0000-4000-8000-000000000002',
    [SEVERITIES.HIGH]: '52000000-0000-4000-8000-000000000003',
  },
  statuses: {
    [STATUSES.SUBMITTED]: '53000000-0000-4000-8000-000000000001',
    [STATUSES.UNDER_REVIEW]: '53000000-0000-4000-8000-000000000002',
    [STATUSES.ASSIGNED]: '53000000-0000-4000-8000-000000000003',
    [STATUSES.IN_PROGRESS]: '53000000-0000-4000-8000-000000000004',
    [STATUSES.RESOLVED]: '53000000-0000-4000-8000-000000000005',
    [STATUSES.REFERRED]: '53000000-0000-4000-8000-000000000006',
    [STATUSES.REJECTED]: '53000000-0000-4000-8000-000000000007',
    [STATUSES.DUPLICATE]: '53000000-0000-4000-8000-000000000008',
  },
});

exports.seed = async function seed(knex) {
  if (env.NODE_ENV === 'production') {
    throw new Error('The initial demo seed cannot be run in production.');
  }

  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 12);
  const ids = {
    admin: '10000000-0000-4000-8000-000000000001',
    fieldOne: '10000000-0000-4000-8000-000000000002',
    fieldTwo: '10000000-0000-4000-8000-000000000003',
    reporterOne: '10000000-0000-4000-8000-000000000004',
    reporterTwo: '10000000-0000-4000-8000-000000000005',
    treeLocation: '54000000-0000-4000-8000-000000000001',
    wasteLocation: '54000000-0000-4000-8000-000000000002',
    fallenLocation: '54000000-0000-4000-8000-000000000003',
    fireLocation: '54000000-0000-4000-8000-000000000004',
    tree: '20000000-0000-4000-8000-000000000001',
    waste: '20000000-0000-4000-8000-000000000002',
    fallen: '20000000-0000-4000-8000-000000000003',
    fire: '20000000-0000-4000-8000-000000000004',
    wasteAssignment: '30000000-0000-4000-8000-000000000001',
    fallenAssignment: '30000000-0000-4000-8000-000000000002',
  };
  const now = new Date();

  const roles = [
    { id: LOOKUP_IDS.roles.REPORTER, code: ROLES.REPORTER, name: 'Reporter', description: 'Can submit and manage own incidents.' },
    { id: LOOKUP_IDS.roles.ADMIN, code: ROLES.ADMIN, name: 'Administrator', description: 'Can administer incidents and users.' },
    { id: LOOKUP_IDS.roles.FIELD_PERSONNEL, code: ROLES.FIELD_PERSONNEL, name: 'Field Personnel', description: 'Can act on assigned incidents.' },
  ];
  const categories = [
    { id: LOOKUP_IDS.categories.TREE_CUTTING, code: CATEGORIES.TREE_CUTTING, name: 'Tree Cutting', description: 'Unauthorized or unlawful tree cutting.' },
    { id: LOOKUP_IDS.categories.WASTE_DUMPING, code: CATEGORIES.WASTE_DUMPING, name: 'Waste Dumping', description: 'Improper disposal of waste.' },
    { id: LOOKUP_IDS.categories.FALLEN_TREE, code: CATEGORIES.FALLEN_TREE, name: 'Fallen Tree', description: 'A fallen tree obstructing access or creating a hazard.' },
    { id: LOOKUP_IDS.categories.FIRE_HAZARD, code: CATEGORIES.FIRE_HAZARD, name: 'Fire Hazard', description: 'Smoke, fire, or dangerous dry vegetation.' },
  ];
  const severities = [
    { id: LOOKUP_IDS.severities.LOW, code: SEVERITIES.LOW, name: 'Low', priority_level: 1 },
    { id: LOOKUP_IDS.severities.MEDIUM, code: SEVERITIES.MEDIUM, name: 'Medium', priority_level: 2 },
    { id: LOOKUP_IDS.severities.HIGH, code: SEVERITIES.HIGH, name: 'High', priority_level: 3 },
  ];
  const statuses = [
    { id: LOOKUP_IDS.statuses.SUBMITTED, code: STATUSES.SUBMITTED, name: 'Submitted', is_terminal: false },
    { id: LOOKUP_IDS.statuses.UNDER_REVIEW, code: STATUSES.UNDER_REVIEW, name: 'Under Review', is_terminal: false },
    { id: LOOKUP_IDS.statuses.ASSIGNED, code: STATUSES.ASSIGNED, name: 'Assigned', is_terminal: false },
    { id: LOOKUP_IDS.statuses.IN_PROGRESS, code: STATUSES.IN_PROGRESS, name: 'In Progress', is_terminal: false },
    { id: LOOKUP_IDS.statuses.RESOLVED, code: STATUSES.RESOLVED, name: 'Resolved', is_terminal: true },
    { id: LOOKUP_IDS.statuses.REFERRED, code: STATUSES.REFERRED, name: 'Referred', is_terminal: true },
    { id: LOOKUP_IDS.statuses.REJECTED, code: STATUSES.REJECTED, name: 'Rejected', is_terminal: true },
    { id: LOOKUP_IDS.statuses.DUPLICATE, code: STATUSES.DUPLICATE, name: 'Duplicate', is_terminal: true },
  ];
  const withTimestamps = (rows) => rows.map((row) => ({ ...row, created_at: now, updated_at: now }));

  const users = [
    { id: ids.admin, full_name: 'ForestShield Administrator', email: 'admin@forestshield.local', role_id: LOOKUP_IDS.roles.ADMIN },
    { id: ids.fieldOne, full_name: 'Alex Rivera', email: 'alex.rivera@forestshield.local', role_id: LOOKUP_IDS.roles.FIELD_PERSONNEL },
    { id: ids.fieldTwo, full_name: 'Jamie Santos', email: 'jamie.santos@forestshield.local', role_id: LOOKUP_IDS.roles.FIELD_PERSONNEL },
    { id: ids.reporterOne, full_name: 'Morgan Reyes', email: 'morgan.reyes@forestshield.local', role_id: LOOKUP_IDS.roles.REPORTER },
    { id: ids.reporterTwo, full_name: 'Taylor Cruz', email: 'taylor.cruz@forestshield.local', role_id: LOOKUP_IDS.roles.REPORTER },
  ].map((user) => ({ ...user, password_hash: passwordHash, is_active: true, created_at: now, updated_at: now }));

  const locations = [
    { id: ids.treeLocation, location_description: 'Northern forest boundary trail', barangay: 'San Isidro', municipality: 'Forest District' },
    { id: ids.wasteLocation, location_description: 'Creek access road, east bank', barangay: 'Maple Grove', municipality: 'Forest District' },
    { id: ids.fallenLocation, location_description: 'Service road near the ranger outpost', barangay: 'Pine Ridge', municipality: 'Forest District' },
    { id: ids.fireLocation, location_description: 'South trail grassland edge', barangay: 'Cedar Point', municipality: 'Forest District' },
  ].map((location) => ({ ...location, created_at: now, updated_at: now }));

  const incidents = [
    {
      id: ids.tree, reference_no: 'FS-2026-0001', reporter_id: ids.reporterOne,
      title: 'Suspected unauthorized tree cutting',
      description: 'Several mature trees appear to have been cut near the northern forest boundary.',
      category_id: LOOKUP_IDS.categories.TREE_CUTTING,
      severity_id: LOOKUP_IDS.severities.HIGH,
      status_id: LOOKUP_IDS.statuses.UNDER_REVIEW,
      latitude: 7.1907, longitude: 125.4553, location_id: ids.treeLocation,
      is_anonymous: false, occurred_at: new Date('2026-10-19T08:30:00Z'),
    },
    {
      id: ids.waste, reference_no: 'FS-2026-0002', reporter_id: ids.reporterTwo,
      title: 'Dumped household waste beside creek',
      description: 'Bags of mixed household waste have been left along the creek bank.',
      category_id: LOOKUP_IDS.categories.WASTE_DUMPING,
      severity_id: LOOKUP_IDS.severities.MEDIUM,
      status_id: LOOKUP_IDS.statuses.ASSIGNED,
      latitude: 7.1974, longitude: 125.4632, location_id: ids.wasteLocation,
      is_anonymous: false, occurred_at: new Date('2026-10-20T05:15:00Z'),
    },
    {
      id: ids.fallen, reference_no: 'FS-2026-0003', reporter_id: ids.reporterOne,
      title: 'Fallen tree blocking access road',
      description: 'A large fallen tree is blocking the service road after overnight rain.',
      category_id: LOOKUP_IDS.categories.FALLEN_TREE,
      severity_id: LOOKUP_IDS.severities.HIGH,
      status_id: LOOKUP_IDS.statuses.IN_PROGRESS,
      latitude: 7.1831, longitude: 125.4487, location_id: ids.fallenLocation,
      is_anonymous: false, occurred_at: new Date('2026-10-21T01:45:00Z'),
    },
    {
      id: ids.fire, reference_no: 'FS-2026-0004', reporter_id: ids.reporterTwo,
      title: 'Smoke observed near dry grassland',
      description: 'A small plume of smoke is visible near dry grass close to the south trail.',
      category_id: LOOKUP_IDS.categories.FIRE_HAZARD,
      severity_id: LOOKUP_IDS.severities.HIGH,
      status_id: LOOKUP_IDS.statuses.SUBMITTED,
      latitude: 7.1765, longitude: 125.4701, location_id: ids.fireLocation,
      is_anonymous: true, occurred_at: new Date('2026-10-21T09:10:00Z'),
    },
  ].map((incident) => ({ ...incident, created_at: now, updated_at: now }));

  const assignments = [
    {
      id: ids.wasteAssignment, incident_id: ids.waste, field_personnel_id: ids.fieldOne, assigned_by: ids.admin,
      instructions: 'Inspect the creek bank, document the waste, and coordinate safe removal.',
      due_date: '2026-10-27', is_active: true, assigned_at: now,
    },
    {
      id: ids.fallenAssignment, incident_id: ids.fallen, field_personnel_id: ids.fieldTwo, assigned_by: ids.admin,
      instructions: 'Secure the road and coordinate debris clearance with the field crew.',
      due_date: '2026-10-26', is_active: true, assigned_at: now,
    },
  ];

  const statusHistory = [
    { incident_id: ids.tree, from_status_id: null, to_status_id: LOOKUP_IDS.statuses.SUBMITTED, changed_by: ids.reporterOne, reason: 'Incident reported.' },
    { incident_id: ids.tree, from_status_id: LOOKUP_IDS.statuses.SUBMITTED, to_status_id: LOOKUP_IDS.statuses.UNDER_REVIEW, changed_by: ids.admin, reason: 'Initial report review started.' },
    { incident_id: ids.waste, from_status_id: null, to_status_id: LOOKUP_IDS.statuses.SUBMITTED, changed_by: ids.reporterTwo, reason: 'Incident reported.' },
    { incident_id: ids.waste, from_status_id: LOOKUP_IDS.statuses.SUBMITTED, to_status_id: LOOKUP_IDS.statuses.ASSIGNED, changed_by: ids.admin, reason: 'Assigned for field inspection.' },
    { incident_id: ids.fallen, from_status_id: null, to_status_id: LOOKUP_IDS.statuses.SUBMITTED, changed_by: ids.reporterOne, reason: 'Incident reported.' },
    { incident_id: ids.fallen, from_status_id: LOOKUP_IDS.statuses.SUBMITTED, to_status_id: LOOKUP_IDS.statuses.ASSIGNED, changed_by: ids.admin, reason: 'Assigned for road clearance.' },
    { incident_id: ids.fallen, from_status_id: LOOKUP_IDS.statuses.ASSIGNED, to_status_id: LOOKUP_IDS.statuses.IN_PROGRESS, changed_by: ids.fieldTwo, reason: 'Field response started.' },
    { incident_id: ids.fire, from_status_id: null, to_status_id: LOOKUP_IDS.statuses.SUBMITTED, changed_by: ids.reporterTwo, reason: 'Incident reported.' },
  ].map((entry) => ({ ...entry, created_at: now }));

  const fieldUpdates = [{
    id: '40000000-0000-4000-8000-000000000001',
    assignment_id: ids.fallenAssignment,
    author_id: ids.fieldTwo,
    update_type: UPDATE_TYPES.OBSERVATION,
    notes: 'Road is blocked by a large trunk. No injuries observed; crew is assessing safe clearance.',
    created_at: now,
    updated_at: now,
  }];

  await knex.transaction(async (trx) => {
    await trx('roles').insert(withTimestamps(roles)).onConflict('id').merge();
    await trx('categories').insert(withTimestamps(categories)).onConflict('id').merge();
    await trx('severities').insert(withTimestamps(severities)).onConflict('id').merge();
    await trx('incident_statuses').insert(withTimestamps(statuses)).onConflict('id').merge();
    await trx('users').insert(users).onConflict('id').merge();
    await trx('locations').insert(locations).onConflict('id').merge();
    await trx('incidents').insert(incidents).onConflict('id').merge();
    await trx('assignments').insert(assignments).onConflict('id').merge();

    const existingUpdates = await trx('field_updates').whereIn('id', fieldUpdates.map((entry) => entry.id)).first();
    if (!existingUpdates) {
      await trx('field_updates').insert(fieldUpdates);
    }

    const trackedIncidentIds = incidents.map((incident) => incident.id);
    await trx('status_history').whereIn('incident_id', trackedIncidentIds).del();
    await trx('status_history').insert(statusHistory);
  });
};
