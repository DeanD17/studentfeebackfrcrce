// Open dropdown
document.querySelectorAll(".rating-dropdown .selected").forEach(selected => {
  selected.addEventListener("click", function(e) {
    e.stopPropagation();
    closeAllDropdowns();
    this.nextElementSibling.style.display = "block";
  });
});

// Select rating
function selectRating(option, value) {
  let dropdown = option.closest(".rating-dropdown");
  dropdown.querySelector(".selected").innerHTML =
    option.innerHTML + ' <span class="arrow">▾</span>';
  dropdown.nextElementSibling.value = value;
  dropdown.querySelector(".options").style.display = "none";
}

// Close all dropdowns
function closeAllDropdowns() {
  document.querySelectorAll(".rating-dropdown .options").forEach(o => {
    o.style.display = "none";
  });
}

// Close when clicking outside
window.addEventListener("click", closeAllDropdowns);

function buildFeedbackDocId(authorId, courseCode) {
  const raw = `${authorId || "anonymous"}_${courseCode || "general"}`;
  return raw.replace(/[^a-zA-Z0-9_-]/g, "_");
}

async function syncFeedbackToSupabase(feedback) {
  const { supabase, isSupabaseConfigured } = await import("./supabase.js");

  if (!isSupabaseConfigured || !supabase) {
    return false;
  }

  const payload = {
    doc_id: buildFeedbackDocId(feedback.authorId, feedback.courseCode),
    ...feedback,
    updated_at: new Date().toISOString()
  };

  const { error } = await supabase
    .from("feedbackData")
    .upsert([payload], { onConflict: "doc_id" });

  if (error) {
    throw error;
  }

  return true;
}

// Submit feedback
async function submitFeedback() {
  let feedback = {
    content: document.getElementById("content").value,
    teaching: document.getElementById("teaching").value,
    materials: document.getElementById("materials").value,
    overall: document.getElementById("overall").value,
    comments: document.getElementById("comments").value,
    courseCode: document.getElementById("courseCode")?.value || "N/A",
    courseName: document.getElementById("courseName")?.value || "Untitled Subject",
    teacher: document.getElementById("teacher")?.value || "Not assigned",
    authorId: document.getElementById("studentId")?.value || "anonymous",
    studentId: document.getElementById("studentId")?.value || "anonymous",
    studentName: document.getElementById("studentName")?.value || "Anonymous",
    isAnonymous: false,
    createdAt: new Date().toISOString()
  };

  if (!feedback.content || !feedback.teaching || !feedback.materials || !feedback.overall) {
    alert("⚠️ Please select ratings for all categories.");
    return;
  }

  let data = JSON.parse(localStorage.getItem("feedbackData") || "[]");
  data.push(feedback);
  localStorage.setItem("feedbackData", JSON.stringify(data));
  localStorage.setItem("feedbackSubmitted", data.length);

  try {
    const synced = await syncFeedbackToSupabase(feedback);
    if (synced) {
      alert("✅ Feedback submitted successfully!");
    } else {
      alert("✅ Feedback saved locally. Add your Supabase URL and anon key in supabase.js to enable cloud sync.");
    }
  } catch (error) {
    console.error("Supabase sync failed:", error);
    alert("✅ Feedback saved locally, but Supabase sync failed.");
  }

  window.location.href = "dashboard.html";
}
