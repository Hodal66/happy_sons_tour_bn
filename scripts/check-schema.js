
const http = require('http');

const query = JSON.stringify({
  query: `
    query {
      __type(name: "AdminCreateUserInput") {
        name
        inputFields {
          name
        }
      }
    }
  `
});

const options = {
  hostname: 'localhost',
  port: 3302,
  path: '/graphql',
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Content-Length': query.length
  }
};

const req = http.request(options, (res) => {
  let data = '';
  res.on('data', (chunk) => { data += chunk; });
  res.on('end', () => {
    console.log(data);
    process.exit(0);
  });
});

req.on('error', (e) => {
  console.error(`problem with request: ${e.message}`);
  process.exit(1);
});

req.write(query);
req.end();
