const { describe, it, mock } = require('node:test');
const assert = require('node:assert');
const bson = require('bson');

const insertedDocuments = [];
const connection = {
	db: () => ({
		collection: () => ({
			createIndex: async () => {},
			insertOne: async document => insertedDocuments.push(document),
		}),
		command: async () => ({ ok: 1 }),
	}),
	close() {},
};

mock.module('../../reverse_engineering/helpers/connectionHelper.js', {
	namedExports: {
		connect: async () => connection,
	},
});

const { applyToInstance } = require('../../forward_engineering/helpers/applyToInstanceHelper');

const logger = { clear() {}, log() {}, progress() {} };

describe('applyToInstance', () => {
	it('inserts samples written with mongo shell helpers', async () => {
		const script = [
			'use shop;',
			'db.getCollection("orders").insert({ "_id": ObjectId("5f1d7a1e2a3b4c5d6e7f8091"), "min": new MinKey(1), "max": MaxKey(1), "code": Code("function () {}") });',
		].join('\n');
		const data = { script, entitiesData: {}, containerData: [{ dbId: 'shop', name: 'orders' }], hiddenKeys: [] };

		const error = await new Promise(resolve => applyToInstance(data, logger, resolve));

		assert.ifError(error);
		const [document] = insertedDocuments;
		assert.ok(document._id instanceof bson.ObjectId);
		assert.strictEqual(document._id.toHexString(), '5f1d7a1e2a3b4c5d6e7f8091');
		assert.ok(document.min instanceof bson.MinKey);
		assert.ok(document.max instanceof bson.MaxKey);
		assert.strictEqual(document.code.code, 'function () {}');
	});
});
