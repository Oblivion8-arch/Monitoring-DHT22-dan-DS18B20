exports.handler = async () => {
  const token = process.env.BLYNK_AUTH_TOKEN;
  const server = process.env.BLYNK_SERVER || "https://sgp1.blynk.cloud";

  if (!token) {
    return {
      statusCode: 500,
      body: JSON.stringify({
        error: "Auth Token belum diatur"
      })
    };
  }

  try {
    const pins = ["v0", "v1", "v2"];

    const values = await Promise.all(
      pins.map(async (pin) => {
        const url = `${server}/external/api/get?token=${encodeURIComponent(token)}&${pin}`;

        const response = await fetch(url);

        if (!response.ok) {
          throw new Error(`Gagal mengambil ${pin}: ${response.status}`);
        }

        return Number(await response.text());
      })
    );

    if (!values.every(Number.isFinite)) {
      throw new Error("Data sensor tidak valid");
    }

    return {
      statusCode: 200,
      headers: {
        "Content-Type": "application/json",
        "Cache-Control": "no-store"
      },
      body: JSON.stringify({
        V0: values[0],
        V1: values[1],
        V2: values[2]
      })
    };

  } catch (error) {
    return {
      statusCode: 502,
      body: JSON.stringify({
        error: error.message
      })
    };
  }
};
