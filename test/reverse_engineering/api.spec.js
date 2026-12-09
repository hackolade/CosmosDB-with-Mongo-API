const { describe, it, mock } = require('node:test');
const assert = require('node:assert');
const bson = require('bson');

const createdAt = new bson.Timestamp({ t: 1, i: 1 });
const documents = [{ _id: new bson.ObjectId(), customerId: new bson.ObjectId(), total: 1.5, createdAt }];
const db = {
	admin: () => ({ buildInfo: async () => ({ version: '4.2.0' }) }),
	collection: () => ({
		countDocuments: async () => documents.length,
		find: () => ({ limit: () => ({ toArray: async () => documents }) }),
	}),
	command: async command =>
		command.customAction
			? { shardKeyDefinition: { region: 'Hash' } }
			: { cursor: { firstBatch: [{ name: '_id_', key: { _id: 1 } }] } },
};

mock.module('../../reverse_engineering/helpers/connectionHelper.js', {
	namedExports: {
		connect: async () => ({ db: () => db, close() {} }),
	},
});

const api = require('../../reverse_engineering/api');

const logger = { clear() {}, log() {}, progress() {} };

describe('getDbCollectionsData', () => {
	it('reads the shard key and detects ObjectId and Timestamp fields', async () => {
		const data = {
			database: 'shop',
			hiddenKeys: [],
			recordSamplingSettings: { active: 'absolute', absolute: { value: 10 } },
			fieldInference: { active: 'alphabetical' },
			includeEmptyCollection: true,
			documentKinds: { orders: { documentKindName: '*' } },
			collectionData: { dataBaseNames: ['orders'], collections: { orders: [] } },
		};

		const [packages, modelInfo] = await new Promise((resolve, reject) => {
			api.getDbCollectionsData(data, logger, (error, ...result) => (error ? reject(error) : resolve(result)));
		});

		const [collection] = packages.flat();
		assert.strictEqual(modelInfo.version, '4.2.0');
		assert.strictEqual(collection.bucketInfo.shardKey, 'region');
		assert.deepStrictEqual(collection.validation.jsonSchema.properties.customerId, { type: 'objectId' });
		assert.deepStrictEqual(collection.validation.jsonSchema.properties.createdAt, { type: 'timestamp' });
		assert.strictEqual(collection.documents[0].createdAt, createdAt);
	});
});
