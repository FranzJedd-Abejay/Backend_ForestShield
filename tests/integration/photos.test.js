/**
 * @file tests/integration/photos.test.js
 * @framework Jest + Supertest
 * @layer Test
 * @description Exercises photo upload and management behavior, including image processing, through the API.
 * @signature Jest describe()/test() / Supertest request(app)
 * @relationships
 *   - `sharp`: Processes and validates uploaded images.
 *   - `../helpers`: Provides shared test helpers and fixtures.
 */

'use strict';


// 2. Third-Party Packages (Express / Knex / Security)
const sharp = require('sharp'); // Processes and validates uploaded images.

// 3. Internal Project Modules (Layer Relationships)
const {
  request,
  app,
  fixtures,
  createIncident,
  transitionIncident,
} = require('../helpers'); // Provides shared test helpers and fixtures.

describe('Incident photo uploads', () => {
  test('accepts a 1 MB JPEG, rejects an 8 MB image and a spoofed .exe', async () => {
    const incident = await createIncident(fixtures().tokens.reporter);
    const jpeg = await sharp({
      create: { width: 8, height: 8, channels: 3, background: { r: 32, g: 96, b: 48 } },
    }).jpeg().toBuffer();
    const oneMegabyteJpeg = Buffer.alloc(1024 * 1024);
    jpeg.copy(oneMegabyteJpeg);

    const accepted = await request(app)
      .post(`/api/incidents/${incident.body.data.incident.id}/photos`)
      .set('Authorization', `Bearer ${fixtures().tokens.reporter}`)
      .attach('photos', oneMegabyteJpeg, {
        filename: 'forest-evidence.jpg',
        contentType: 'image/jpeg',
      });
    expect(accepted.status).toBe(201);
    expect(accepted.body.data.photos).toHaveLength(1);
    const photoId = accepted.body.data.photos[0].id;

    const png = await sharp({
      create: { width: 3, height: 3, channels: 3, background: { r: 12, g: 145, b: 53 } },
    }).png().toBuffer();
    const webp = await sharp({
      create: { width: 3, height: 3, channels: 3, background: { r: 77, g: 31, b: 111 } },
    }).webp().toBuffer();
    const morePhotos = await request(app)
      .post(`/api/incidents/${incident.body.data.incident.id}/photos`)
      .set('Authorization', `Bearer ${fixtures().tokens.reporter}`)
      .attach('photos', png, { filename: 'canopy.png', contentType: 'image/png' })
      .attach('photos', webp, { filename: 'canopy.webp', contentType: 'image/webp' });
    expect(morePhotos.status).toBe(201);
    const adminList = await request(app)
      .get(`/api/incidents/${incident.body.data.incident.id}/photos`)
      .set('Authorization', `Bearer ${fixtures().tokens.admin}`);
    expect(adminList.status).toBe(200);
    expect(adminList.body.data).toHaveLength(3);

    const listed = await request(app)
      .get(`/api/incidents/${incident.body.data.incident.id}/photos`)
      .set('Authorization', `Bearer ${fixtures().tokens.reporter}`);
    expect(listed.status).toBe(200);
    expect(listed.body.data).toHaveLength(3);
    const staticPhoto = await request(app).get(listed.body.data[0].file_url);
    expect(staticPhoto.status).toBe(200);
    expect(staticPhoto.headers['x-content-type-options']).toBe('nosniff');

    const tooLarge = await request(app)
      .post(`/api/incidents/${incident.body.data.incident.id}/photos`)
      .set('Authorization', `Bearer ${fixtures().tokens.reporter}`)
      .attach('photos', Buffer.alloc(8 * 1024 * 1024), {
        filename: 'oversized.jpg',
        contentType: 'image/jpeg',
      });
    expect(tooLarge.status).toBe(413);
    expect(tooLarge.body.error.code).toBe('FILE_TOO_LARGE');

    const spoofed = await request(app)
      .post(`/api/incidents/${incident.body.data.incident.id}/photos`)
      .set('Authorization', `Bearer ${fixtures().tokens.reporter}`)
      .attach('photos', jpeg, {
        filename: 'evidence.exe',
        contentType: 'image/jpeg',
      });
    expect(spoofed.status).toBe(415);
    expect(spoofed.body.error.code).toBe('UNSUPPORTED_MEDIA_TYPE');

    const unexpectedField = await request(app)
      .post(`/api/incidents/${incident.body.data.incident.id}/photos`)
      .set('Authorization', `Bearer ${fixtures().tokens.reporter}`)
      .attach('file', jpeg, { filename: 'wrong-field.jpg', contentType: 'image/jpeg' });
    expect(unexpectedField.status).toBe(400);

    await transitionIncident(
      incident.body.data.incident.id,
      fixtures().tokens.admin,
      'UNDER_REVIEW',
    );
    await request(app)
      .post(`/api/incidents/${incident.body.data.incident.id}/assignments`)
      .set('Authorization', `Bearer ${fixtures().tokens.admin}`)
      .send({ field_personnel_id: fixtures().users.field.id })
      .expect(201);
    const assignedView = await request(app)
      .get(`/api/incidents/${incident.body.data.incident.id}/photos`)
      .set('Authorization', `Bearer ${fixtures().tokens.field}`);
    const unassignedView = await request(app)
      .get(`/api/incidents/${incident.body.data.incident.id}/photos`)
      .set('Authorization', `Bearer ${fixtures().tokens.fieldTwo}`);
    expect(assignedView.status).toBe(200);
    expect(unassignedView.status).toBe(403);

    const deleted = await request(app)
      .delete(`/api/incidents/${incident.body.data.incident.id}/photos/${photoId}`)
      .set('Authorization', `Bearer ${fixtures().tokens.admin}`);
    expect(deleted.status).toBe(200);
    for (const photo of morePhotos.body.data.photos) {
      const adminDeleted = await request(app)
        .delete(`/api/incidents/${incident.body.data.incident.id}/photos/${photo.id}`)
        .set('Authorization', `Bearer ${fixtures().tokens.admin}`);
      expect(adminDeleted.status).toBe(200);
    }
  });
});
