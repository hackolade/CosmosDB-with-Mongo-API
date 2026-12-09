const { MongoClient, MongoCompatibilityError } = require('mongodb');
const { escapeV6IpForURL } = require('./escapeV6IPForURL');

const UNSUPPORTED_SERVER_MESSAGE =
	'This account runs a server version older than 5.0. Hackolade Studio supports Azure Cosmos DB for MongoDB 5.0 and later. You can upgrade the server version in the Azure portal.';

function generateConnectionParams(connectionInfo) {
	return {
		url: `mongodb://${encodeURIComponent(connectionInfo.userName)}:${encodeURIComponent(connectionInfo.password)}@${escapeV6IpForURL({ host: connectionInfo.host })}:${connectionInfo.port}/?ssl=true`,
		options: {
			tlsAllowInvalidCertificates: true,
		},
	};
}

// Driver 7 refuses servers older than MongoDB 4.4, but only reports it after the 30-second server selection timeout.
const connectClient = async ({ url, options }) => {
	const client = new MongoClient(url, options);
	let onServerChange;
	const unsupportedServer = new Promise((resolve, reject) => {
		onServerChange = ({ newDescription }) => {
			if (newDescription.error instanceof MongoCompatibilityError) {
				reject(new Error(UNSUPPORTED_SERVER_MESSAGE));
			}
		};
		client.on('serverDescriptionChanged', onServerChange);
	});

	try {
		return await Promise.race([client.connect(), unsupportedServer]);
	} catch (error) {
		await client.close();
		throw error;
	} finally {
		client.off('serverDescriptionChanged', onServerChange);
	}
};

function connect(connectionInfo) {
	return connectClient(generateConnectionParams(connectionInfo));
}

module.exports = {
	connect,
};
