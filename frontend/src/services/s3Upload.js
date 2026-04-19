const API_BASE = import.meta.env.VITE_API_URL;

// photoKeys: ["photo_0", "photo_1", ...] — no room labels
export async function getPresignedUrls(photoKeys, jobId) {
  const rooms = photoKeys.join(",");
  const res = await fetch(`${API_BASE}/presigned-urls?jobId=${jobId}&rooms=${rooms}`);
  const data = await res.json();
  console.log("Presigned URL response:", data);
  return data;
}

export async function uploadToS3(presignedUrl, file, onProgress) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.upload.addEventListener("progress", (e) => {
      if (e.lengthComputable) onProgress(Math.round((e.loaded / e.total) * 100));
    });
    xhr.addEventListener("load", () =>
      xhr.status < 300 ? resolve() : reject(xhr.status)
    );
    xhr.addEventListener("error", reject);
    xhr.open("PUT", presignedUrl);
    xhr.setRequestHeader("Content-Type", file.type);
    xhr.send(file);
  });
}

// photoKeys: ["photo_0", "photo_1", ...] — Vision Lambda will infer room type from the image itself
export async function startJob(jobId, photoKeys, form) {
  const res = await fetch(`${API_BASE}/start-job`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      jobId,
      address: `${form.address}, ${form.city}, ${form.state} ${form.zip}`,
      subleaseStart: form.dateStart,
      subleaseEnd: form.dateEnd,
      photos: photoKeys.map((key) => ({
        s3Key: `${jobId}/photos/${key}.jpg`,
      })),
    }),
  });
  if (!res.ok) throw new Error(`start-job failed: ${res.status}`);
  return res.json().catch(() => ({}));
}

export async function pollForResult(jobId) {
  const res = await fetch(`${API_BASE}/agent-result?jobId=${jobId}`);
  if (!res.ok) throw new Error(`poll failed: ${res.status}`);
  return res.json();
}

export async function postListing(jobId, listing, selectedPlatforms, credentials) {
  const res = await fetch(`${API_BASE}/post-listing`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ jobId, listing, platforms: selectedPlatforms, credentials }),
  });
  if (!res.ok) throw new Error(`post-listing failed: ${res.status}`);
  return res.json().catch(() => ({}));
}

export async function pollForListingUrls(jobId) {
  const res = await fetch(`${API_BASE}/listing-urls?jobId=${jobId}`);
  if (!res.ok) throw new Error(`listing-urls poll failed: ${res.status}`);
  return res.json();
}