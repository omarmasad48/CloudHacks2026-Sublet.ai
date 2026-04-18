const API_BASE = import.meta.env.VITE_API_URL;

// 1. GET with query params instead of POST with body
export async function getPresignedUrls(labeledPhotos, jobId) {
  const rooms = labeledPhotos
    .map((p) => p.label.toLowerCase().replace(" ", "_"))
    .join(",");

  const res = await fetch(
    `${API_BASE}/presigned-urls?jobId=${jobId}&rooms=${rooms}`
  );
    console.log("Status:", res.status);           // see the actual status code
    const data = await res.json();
    console.log("Raw response:", data);           // see the actual response shape
    return data;
}

// 2. uploadToS3 stays exactly the same — no changes needed
export async function uploadToS3(presignedUrl, file, onProgress) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.upload.addEventListener("progress", (e) => {
      if (e.lengthComputable) onProgress(Math.round((e.loaded / e.total) * 100));
    });
    xhr.addEventListener("load", () => xhr.status < 300 ? resolve() : reject(xhr.status));
    xhr.addEventListener("error", reject);
    xhr.open("PUT", presignedUrl);
    xhr.setRequestHeader("Content-Type", file.type);
    xhr.send(file);
  });
}

export async function startJob(jobId, labeledPhotos, form, selectedPlatforms, credentials) {
  return fetch(`${API_BASE}/start-job`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      jobId,
      address: `${form.address}, ${form.city}, ${form.state} ${form.zip}`,
      subleaseStart: form.dateStart,
      subleaseEnd: form.dateEnd,
      photos: labeledPhotos.map((p) => ({
        room: p.label.toLowerCase().replace(" ", "_"),
        s3Key: `${jobId}/photos/${p.label.toLowerCase().replace(" ", "_")}.jpg`,
      })),
      platforms: selectedPlatforms,
      credentials, // { reddit: { username, password }, ... }
    }),
  });
}