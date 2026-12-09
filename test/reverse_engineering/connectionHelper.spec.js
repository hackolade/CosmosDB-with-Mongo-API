const { describe, it, mock } = require('node:test');
const assert = require('node:assert');
const { EventEmitter } = require('node:events');

class MongoCompatibilityError extends Error {}

class MongoClient extends EventEmitter {
	connect() {
		this.emit('serverDescriptionChanged', {
			newDescription: { error: new MongoCompatibilityError('reports maximum wire version 8') },
		});
		return new Promise(() => {});
	}

	async close() {}
}

mock.module('mongodb', { namedExports: { MongoClient, MongoCompatibilityError } });

const { connect } = require('../../reverse_engineering/helpers/connectionHelper');

describe('connect', () => {
	it('fails at once with a plain message on a server older than MongoDB 4.4', async () => {
		await assert.rejects(
			connect({ host: 'account.mongo.cosmos.azure.com', port: 10255, userName: 'account', password: 'key' }),
			/Hackolade Studio supports Azure Cosmos DB for MongoDB 5.0 and later/u,
		);
	});
});
