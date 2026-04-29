import http from "http";

const req = http.request(
  {
    hostname: "localhost",
    port: 3000,
    path: "/api/analyze",
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
  },
  (res) => {
    let data = "";
    res.on("data", (chunk) => {
      data += chunk;
    });
    res.on("end", () => {
      console.log("Response:", res.statusCode);
      console.log("Body:", data.substring(0, 100)); // only first 100
    });
  }
);

req.on("error", (error) => {
  console.error("Error:", error);
});

req.write(JSON.stringify({ image: null, description: "Hello", roomType: "Khác" }));
req.end();
