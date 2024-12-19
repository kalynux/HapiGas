const http = require('http');

http.createServer((req, res) => {
  const readableStream = fs.createReadStream('video.mp4');
  res.writeHead(200, { 'Content-Type': 'video/mp4' });
  readableStream.pipe(res);
}).listen(8000);
