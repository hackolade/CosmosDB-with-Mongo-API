const MongoClient = require('mongodb').MongoClient;
const { escapeV6IpForURL } = require('./escapeV6IPForURL');

function generateConnectionParams(connectionInfo) {
	return {
		url: `mongodb://${encodeURIComponent(connectionInfo.userName)}:${encodeURIComponent(connectionInfo.password)}@${escapeV6IpForURL({ host: connectionInfo.host })}:${connectionInfo.port}/?ssl=true`,
		options: {
			tlsAllowInvalidCertificates: true,
		},
	};
}

function connect(connectionInfo) {
	const params = generateConnectionParams(connectionInfo);

	return MongoClient.connect(params.url, params.options);
}

module.exports = {
	connect,
};
