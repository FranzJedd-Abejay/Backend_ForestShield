'use strict';
const bcrypt = require('bcrypt'); // Hashes and verifies user passwords.
const { CATEGORIES, ROLES, SEVERITIES, STATUSES, UPDATE_TYPES } = require('../src/config/constants'); // Provides shared domain constants and enumerations.
const env = require('../src/config/env'); // Provides validated runtime environment configuration.

const DEMO_PASSWORD = 'ForestShieldDemo!2026';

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
    tree: '20000000-0000-4000-8000-000000000001',
    waste: '20000000-0000-4000-8000-000000000002',
    fallen: '20000000-0000-4000-8000-000000000003',
    fire: '20000000-0000-4000-8000-000000000004',
    wasteAssignment: '30000000-0000-4000-8000-000000000001',
    fallenAssignment: '30000000-0000-4000-8000-000000000002',
  };
  const now = new Date();
  const users = [
    { id: ids.admin, full_name: 'ForestShield Administrator', email: 'admin@forestshield.local', role: ROLES.ADMIN },
    { id: ids.fieldOne, full_name: 'Alex Rivera', email: 'alex.rivera@forestshield.local', role: ROLES.FIELD_PERSONNEL },
    { id: ids.fieldTwo, full_name: 'Jamie Santos', email: 'jamie.santos@forestshield.local', role: ROLES.FIELD_PERSONNEL },
    { id: ids.reporterOne, full_name: 'Morgan Reyes', email: 'morgan.reyes@forestshield.local', role: ROLES.REPORTER },
    { id: ids.reporterTwo, full_name: 'Taylor Cruz', email: 'taylor.cruz@forestshield.local', role: ROLES.REPORTER },
  ].map((user) => ({
    ...user,
    password_hash: passwordHash,
    is_active: true,
    created_at: now,
    updated_at: now,
  }));

  const incidents = [
    {
      id: ids.tree,
      reference_no: 'FS-2026-0001',
      reporter_id: ids.reporterOne,
      title: 'Suspected unauthorized tree cutting',
      description: 'Several mature trees appear to have been cut near the northern forest boundary.',
      category: CATEGORIES.TREE_CUTTING,
      severity: SEVERITIES.HIGH,
      status: STATUSES.UNDER_REVIEW,
      latitude: 7.1907,
      longitude: 125.4553,
      location_description: 'Northern forest boundary trail',
      barangay: 'San Isidro',
      municipality: 'Forest District',
      is_anonymous: false,
      occurred_at: new Date('2026-10-19T08:30:00Z'),
    },
    {
      id: ids.waste,
      reference_no: 'FS-2026-0002',
      reporter_id: ids.reporterTwo,
      title: 'Dumped household waste beside creek',
      description: 'Bags of mixed household waste have been left along the creek bank.',
      category: CATEGORIES.WASTE_DUMPING,
      severity: SEVERITIES.MEDIUM,
      status: STATUSES.ASSIGNED,
      latitude: 7.1974,
      longitude: 125.4632,
      location_description: 'Creek access road, east bank',
      barangay: 'Maple Grove',
      municipality: 'Forest District',
      is_anonymous: false,
      occurred_at: new Date('2026-10-20T05:15:00Z'),
    },
    {
      id: ids.fallen,
      reference_no: 'FS-2026-0003',
      reporter_id: ids.reporterOne,
      title: 'Fallen tree blocking access road',
      description: 'A large fallen tree is blocking the service road after overnight rain.',
      category: CATEGORIES.FALLEN_TREE,
      severity: SEVERITIES.HIGH,
      status: STATUSES.IN_PROGRESS,
      latitude: 7.1831,
      longitude: 125.4487,
      location_description: 'Service road near the ranger outpost',
      barangay: 'Pine Ridge',
      municipality: 'Forest District',
      is_anonymous: false,
      occurred_at: new Date('2026-10-21T01:45:00Z'),
    },
    {
      id: ids.fire,
      reference_no: 'FS-2026-0004',
      reporter_id: ids.reporterTwo,
      title: 'Smoke observed near dry grassland',
      description: 'A small plume of smoke is visible near dry grass close to the south trail.',
      category: CATEGORIES.FIRE_HAZARD,
      severity: SEVERITIES.HIGH,
      status: STATUSES.SUBMITTED,
      latitude: 7.1765,
      longitude: 125.4701,
      location_description: 'South trail grassland edge',
      barangay: 'Cedar Point',
      municipality: 'Forest District',
      is_anonymous: true,
      occurred_at: new Date('2026-10-21T09:10:00Z'),
    },
  ].map((incident) => ({
    ...incident,
    created_at: now,
    updated_at: now,
  }));

  const assignments = [
    {
      id: ids.wasteAssignment,
      incident_id: ids.waste,
      field_personnel_id: ids.fieldOne,
      assigned_by: ids.admin,
      instructions: 'Inspect the creek bank, document the waste, and coordinate safe removal.',
      due_date: '2026-10-27',
      is_active: true,
      assigned_at: now,
    },
    {
      id: ids.fallenAssignment,
      incident_id: ids.fallen,
      field_personnel_id: ids.fieldTwo,
      assigned_by: ids.admin,
      instructions: 'Secure the road and coordinate debris clearance with the field crew.',
      due_date: '2026-10-26',
      is_active: true,
      assigned_at: now,
    },
  ];

  const statusHistory = [
    { incident_id: ids.tree, from_status: null, to_status: STATUSES.SUBMITTED, changed_by: ids.reporterOne, reason: 'Incident reported.' },
    { incident_id: ids.tree, from_status: STATUSES.SUBMITTED, to_status: STATUSES.UNDER_REVIEW, changed_by: ids.admin, reason: 'Initial report review started.' },
    { incident_id: ids.waste, from_status: null, to_status: STATUSES.SUBMITTED, changed_by: ids.reporterTwo, reason: 'Incident reported.' },
    { incident_id: ids.waste, from_status: STATUSES.SUBMITTED, to_status: STATUSES.ASSIGNED, changed_by: ids.admin, reason: 'Assigned for field inspection.' },
    { incident_id: ids.fallen, from_status: null, to_status: STATUSES.SUBMITTED, changed_by: ids.reporterOne, reason: 'Incident reported.' },
    { incident_id: ids.fallen, from_status: STATUSES.SUBMITTED, to_status: STATUSES.ASSIGNED, changed_by: ids.admin, reason: 'Assigned for road clearance.' },
    { incident_id: ids.fallen, from_status: STATUSES.ASSIGNED, to_status: STATUSES.IN_PROGRESS, changed_by: ids.fieldTwo, reason: 'Field response started.' },
    { incident_id: ids.fire, from_status: null, to_status: STATUSES.SUBMITTED, changed_by: ids.reporterTwo, reason: 'Incident reported.' },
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
    await trx('users').insert(users).onConflict('id').merge();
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
