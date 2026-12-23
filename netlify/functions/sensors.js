
exports.handler = async function (event, context) {
  const token = process.env.BLYNK_AUTH_TOKEN;

  if (!token) {
    return {
      statusCode: 500,
      headers: {
        "Content-Type": "application/json",
        "Cache-Control": "no-store"
      },
      body: JSON.stringify({
        error: "BLYNK_AUTH_TOKEN belum diatur di Netlify."
      })
    };
  }

  const baseURL = "https://sgp1.blynk.cloud/external/api";

  const headers = {
    "Content-Type": "application/json"
  };

  try {
    // Memeriksa apakah perangkat ESP32 online di Blynk
    const statusResponse = await fetch(
      `${baseURL}/isHardwareConnected?token=${encodeURIComponent(token)}`,
      {
        method: "GET",
        headers,
        signal: AbortSignal.timeout(10000),
        cache: "no-store"
      }
    );

    if (!statusResponse.ok) {
      throw new Error("Gagal memeriksa status perangkat Blynk.");
    }

    const statusText = (await statusResponse.text()).trim();

    const blynkOnline =
      statusText === "true" ||
      statusText === "1";

    // Jika offline, jangan mengambil data sensor
    if (!blynkOnline) {
      return {
        statusCode: 200,
        headers: {
          "Content-Type": "application/json",
          "Cache-Control": "no-store"
        },
        body: JSON.stringify({
          blynkOnline: false,
          V0: null,
          V1: null,
          V2: null
        })
      };
    }

    // Mengambil data sensor hanya jika perangkat online
    const pins = ["V0", "V1", "V2"];

    const results = await Promise.all(
      pins.map(async (pin) => {
        const response = await fetch(
          `${baseURL}/get?token=${encodeURIComponent(token)}&${pin}`,
          {
            method: "GET",
            signal: AbortSignal.timeout(10000),
            cache: "no-store"
          }
        );

        if (!response.ok) {
          throw new Error(`Gagal membaca ${pin}`);
        }

        const value = await response.json();

        const numberValue = Number(
          Array.isArray(value) ? value[0] : value
        );

        if (!Number.isFinite(numberValue)) {
          throw new Error(`Data ${pin} tidak valid`);
        }

        return numberValue;
      })
    );

    return {
      statusCode: 200,
      headers: {
        "Content-Type": "application/json",
        "Cache-Control": "no-store"
      },
      body: JSON.stringify({
        blynkOnline: true,
        V0: results[0],
        V1: results[1],
        V2: results[2]
      })
    };

  } catch (error) {
    return {
      statusCode: 200,
      headers: {
        "Content-Type": "application/json",
        "Cache-Control": "no-store"
      },
      body: JSON.stringify({
        blynkOnline: false,
        V0: null,
        V1: null,
        V2: null,
        error: error.message
      })
    };
  }
};
