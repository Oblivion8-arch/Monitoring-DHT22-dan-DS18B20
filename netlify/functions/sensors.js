
exports.handler = async () => {
  const token = process.env.BLYNK_AUTH_TOKEN;
  const server = process.env.BLYNK_SERVER;

  if (!token || !server) {
    return {
      statusCode: 500,
      headers: {
        "Content-Type": "application/json",
        "Cache-Control": "no-store"
      },
      body: JSON.stringify({
        error: "BLYNK_AUTH_TOKEN atau BLYNK_SERVER belum diatur",
        blynkOnline: false
      })
    };
  }

  try {
    // Periksa koneksi ESP32 ke Blynk
    const statusUrl =
      `${server}/external/api/isHardwareConnected?token=${encodeURIComponent(token)}`;

    const statusResponse = await fetch(statusUrl);

    if (!statusResponse.ok) {
      throw new Error(
        `Gagal memeriksa koneksi Blynk: ${statusResponse.status}`
      );
    }

    const statusText = (await statusResponse.text()).trim().toLowerCase();

    const isOnline = statusText === "true" || statusText === "1";

    // Jika ESP32 offline, jangan mengambil data sensor
    if (!isOnline) {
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

    // Jika online, ambil data dari ketiga Virtual Pin
    const pins = ["v0", "v1", "v2"];

    const values = await Promise.all(
      pins.map(async (pin) => {
        const url =
          `${server}/external/api/get?token=${encodeURIComponent(token)}&${pin}`;

        const response = await fetch(url);

        if (!response.ok) {
          throw new Error(
            `Gagal mengambil ${pin}: ${response.status}`
          );
        }

        return Number((await response.text()).trim());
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
        blynkOnline: true,
        V0: values[0],
        V1: values[1],
        V2: values[2]
      })
    };

  } catch (error) {
    return {
      statusCode: 502,
      headers: {
        "Content-Type": "application/json",
        "Cache-Control": "no-store"
      },
      body: JSON.stringify({
        blynkOnline: false,
        error: error.message
      })
    };
  }
};
