import { db } from "./firebase.js";
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  setDoc
} from "https://www.gstatic.com/firebasejs/12.9.0/firebase-firestore.js";

function courseKey(course) {
  const parts = [
    course?.ownerId || "",
    course?.year || "",
    course?.dept || "",
    course?.code || ""
  ];
  return parts.map(part => String(part || "").trim()).join("__");
}

function courseMatchesCourse(target, candidate) {
  const targetCode = String(target?.code || "").trim();
  const candidateCode = String(candidate?.code || "").trim();
  const targetYear = String(target?.year || "").trim();
  const candidateYear = String(candidate?.year || "").trim();
  const targetDept = String(target?.dept || "").trim();
  const candidateDept = String(candidate?.dept || "").trim();
  const targetOwnerId = String(target?.ownerId || target?.owner_id || "").trim();
  const candidateOwnerId = String(candidate?.ownerId || candidate?.owner_id || "").trim();
  const targetTeacherId = String(target?.teacherId || target?.teacher_id || "").trim();
  const candidateTeacherId = String(candidate?.teacherId || candidate?.teacher_id || "").trim();
  const targetTeacher = String(target?.teacher || "").trim().toLowerCase();
  const candidateTeacher = String(candidate?.teacher || "").trim().toLowerCase();

  if (!targetCode || !candidateCode || targetCode !== candidateCode) {
    return false;
  }

  const yearMatches = !targetYear || !candidateYear || targetYear === candidateYear;
  const deptMatches = !targetDept || !candidateDept || targetDept === candidateDept;
  const ownerMatches = !targetOwnerId || !candidateOwnerId || targetOwnerId === candidateOwnerId;
  const teacherIdMatches = !targetTeacherId || !candidateTeacherId || targetTeacherId === candidateTeacherId;
  const teacherMatches = !targetTeacher || !candidateTeacher || targetTeacher === candidateTeacher;

  return yearMatches && deptMatches && ownerMatches && teacherIdMatches && teacherMatches;
}

function normalizeCourse(row) {
  return {
    year: row.year || "",
    dept: row.dept || "",
    code: row.code || "",
    name: row.name || "",
    teacher: row.teacher || "",
    teacherId: row.teacherId || row.teacher_id || "",
    ownerId: row.ownerId || row.owner_id || "",
    ownerRole: row.ownerRole || row.owner_role || "",
    visibility: row.visibility || "",
    createdAt: row.createdAt || row.created_at || "",
    updatedAt: row.updatedAt || row.updated_at || ""
  };
}

function normalizeFeedback(row) {
  return {
    content: row.content || "",
    teaching: row.teaching || "",
    materials: row.materials || "",
    overall: row.overall || "",
    comments: row.comments || row.comment || "",
    courseCode: row.courseCode || row.course_code || "",
    courseName: row.courseName || row.course_name || "",
    teacher: row.teacher || "",
    authorId: row.authorId || row.author_id || row.studentId || row.student_id || "",
    isAnonymous: Boolean(row.isAnonymous || row.is_anonymous),
    studentId: row.studentId || row.student_id || "",
    studentName: row.studentName || row.student_name || "",
    rating: row.rating || "",
    createdAt: row.createdAt || row.created_at || "",
    updatedAt: row.updatedAt || row.updated_at || ""
  };
}

async function fetchCoursesFromSupabase() {
  const snapshot = await getDocs(collection(db, "courses"));
  return snapshot.docs
    .map(item => normalizeCourse(item.data()))
    .sort((a, b) => String(a.createdAt || "").localeCompare(String(b.createdAt || "")));
}

async function writeCourseToSupabase(payload) {
  const courseRef = doc(db, "courses", payload.course_key);
  await setDoc(courseRef, payload, { merge: true });
}

function buildFeedbackDocKey(feedback) {
  const raw = `${feedback?.authorId || feedback?.studentId || ""}_${feedback?.courseCode || ""}`;
  return raw.replace(/[^a-zA-Z0-9_-]/g, "_");
}

function buildFeedbackSummary(item) {
  return {
    courseCode: item.courseCode,
    rating: item.rating,
    comment: item.comments || "No comment",
    teacher: item.teacher,
    isAnonymous: item.isAnonymous,
    authorId: item.authorId,
    studentId: item.studentId,
    studentName: item.studentName,
    createdAt: item.createdAt
  };
}

function feedbackMatchesCourse(feedback, course) {
  const feedbackCode = String(feedback?.courseCode || "").trim();
  const courseCode = String(course?.code || "").trim();

  return Boolean(feedbackCode && courseCode && feedbackCode === courseCode);
}

function removeLocalFeedbackForCourse(course) {
  const localDetailed = JSON.parse(localStorage.getItem("feedbackData") || "[]");
  const localSummary = JSON.parse(localStorage.getItem("feedbacks") || "[]");
  const nextDetailed = localDetailed.filter(item => !feedbackMatchesCourse(item, course));
  const nextSummary = localSummary.length
    ? localSummary.filter(item => !feedbackMatchesCourse(item, course))
    : nextDetailed.map(buildFeedbackSummary);

  localStorage.setItem("feedbackData", JSON.stringify(nextDetailed));
  localStorage.setItem("feedbacks", JSON.stringify(nextSummary));
  localStorage.setItem("feedbackSubmitted", String(nextDetailed.length));

  return { detailed: nextDetailed, summary: nextSummary };
}

function feedbackMatchesStudent(feedback, studentId) {
  const targetId = String(studentId || "").trim();
  const feedbackStudentId = String(feedback?.authorId || feedback?.studentId || "").trim();

  return Boolean(targetId && feedbackStudentId === targetId);
}

function removeLocalFeedbackForStudent(studentId) {
  const localDetailed = JSON.parse(localStorage.getItem("feedbackData") || "[]");
  const localSummary = JSON.parse(localStorage.getItem("feedbacks") || "[]");
  const nextDetailed = localDetailed.filter(item => !feedbackMatchesStudent(item, studentId));
  const nextSummary = localSummary.length
    ? localSummary.filter(item => !feedbackMatchesStudent(item, studentId))
    : nextDetailed.map(buildFeedbackSummary);

  localStorage.setItem("feedbackData", JSON.stringify(nextDetailed));
  localStorage.setItem("feedbacks", JSON.stringify(nextSummary));
  localStorage.setItem("feedbackSubmitted", String(nextDetailed.length));

  return { detailed: nextDetailed, summary: nextSummary };
}

export async function fetchCourses() {
  if (!db) {
    return JSON.parse(localStorage.getItem("courses") || "[]");
  }

  const courses = await fetchCoursesFromSupabase();
  localStorage.setItem("courses", JSON.stringify(courses));
  return courses;
}

export async function fetchFeedbackEntries() {
  if (!db) {
    const localDetailed = JSON.parse(localStorage.getItem("feedbackData") || "[]");
    const localSummary = JSON.parse(localStorage.getItem("feedbacks") || "[]");
    return { detailed: localDetailed, summary: localSummary };
  }

  const snapshot = await getDocs(collection(db, "feedbackData"));
  const detailed = snapshot.docs
    .map(item => normalizeFeedback(item.data()))
    .sort((a, b) => String(a.createdAt || "").localeCompare(String(b.createdAt || "")));
  const summary = detailed.map(buildFeedbackSummary);

  localStorage.setItem("feedbackData", JSON.stringify(detailed));
  localStorage.setItem("feedbacks", JSON.stringify(summary));

  return { detailed, summary };
}

export async function upsertCourse(course) {
  const normalizedCourse = normalizeCourse(course);
  const localCourses = JSON.parse(localStorage.getItem("courses") || "[]");
  const nextCourses = localCourses.slice();
  const existingIndex = nextCourses.findIndex(item => courseKey(item) === courseKey(normalizedCourse));

  if (existingIndex === -1) {
    nextCourses.push(normalizedCourse);
  } else {
    nextCourses[existingIndex] = { ...nextCourses[existingIndex], ...normalizedCourse };
  }

  localStorage.setItem("courses", JSON.stringify(nextCourses));

  if (!db) {
    return { synced: false, courses: nextCourses };
  }

  const payload = {
    course_key: courseKey(normalizedCourse),
    year: normalizedCourse.year,
    dept: normalizedCourse.dept,
    code: normalizedCourse.code,
    name: normalizedCourse.name,
    teacher: normalizedCourse.teacher,
    teacher_id: normalizedCourse.teacherId,
    owner_id: normalizedCourse.ownerId,
    owner_role: normalizedCourse.ownerRole,
    visibility: normalizedCourse.visibility,
    created_at: normalizedCourse.createdAt || new Date().toISOString(),
    updated_at: new Date().toISOString()
  };

  await writeCourseToSupabase(payload);

  return { synced: true, courses: nextCourses };
}

export async function upsertFeedbackEntry(feedback) {
  const normalizedFeedback = normalizeFeedback(feedback);
  const docKey = buildFeedbackDocKey(normalizedFeedback);
  const localDetailed = JSON.parse(localStorage.getItem("feedbackData") || "[]");
  const nextDetailed = localDetailed.slice();
  const existingIndex = nextDetailed.findIndex(item => buildFeedbackDocKey(item) === docKey);

  if (existingIndex === -1) {
    nextDetailed.push(normalizedFeedback);
  } else {
    nextDetailed[existingIndex] = { ...nextDetailed[existingIndex], ...normalizedFeedback };
  }

  const nextSummary = nextDetailed.map(buildFeedbackSummary);
  localStorage.setItem("feedbackData", JSON.stringify(nextDetailed));
  localStorage.setItem("feedbacks", JSON.stringify(nextSummary));
  localStorage.setItem("feedbackSubmitted", String(nextDetailed.length));

  if (!db) {
    return { synced: false, detailed: nextDetailed, summary: nextSummary };
  }

  const payload = {
    doc_id: docKey,
    content: normalizedFeedback.content,
    teaching: normalizedFeedback.teaching,
    materials: normalizedFeedback.materials,
    overall: normalizedFeedback.overall,
    comments: normalizedFeedback.comments,
    courseCode: normalizedFeedback.courseCode,
    courseName: normalizedFeedback.courseName,
    teacher: normalizedFeedback.teacher,
    authorId: normalizedFeedback.authorId,
    isAnonymous: normalizedFeedback.isAnonymous,
    studentId: normalizedFeedback.studentId,
    studentName: normalizedFeedback.studentName,
    rating: normalizedFeedback.rating,
    createdAt: normalizedFeedback.createdAt || new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };

  await setDoc(doc(db, "feedbackData", docKey), payload, { merge: true });

  return { synced: true, detailed: nextDetailed, summary: nextSummary };
}

export async function deleteCourse(course) {
  const targetKey = courseKey(course);
  const nextCourses = JSON.parse(localStorage.getItem("courses") || "[]")
    .filter(item => courseKey(item) !== targetKey && !courseMatchesCourse(course, item));
  const feedback = removeLocalFeedbackForCourse(course);

  localStorage.setItem("courses", JSON.stringify(nextCourses));

  if (!db) {
    return { synced: false, courses: nextCourses, feedback };
  }

  const courseSnapshot = await getDocs(collection(db, "courses"));
  const matchingCourseDocs = courseSnapshot.docs.filter(item =>
    item.id === targetKey || courseMatchesCourse(course, normalizeCourse(item.data()))
  );
  await Promise.all(
    matchingCourseDocs.length
      ? matchingCourseDocs.map(item => deleteDoc(doc(db, "courses", item.id)))
      : [deleteDoc(doc(db, "courses", targetKey))]
  );

  const feedbackSnapshot = await getDocs(collection(db, "feedbackData"));
  await Promise.all(
    feedbackSnapshot.docs
      .filter(item => feedbackMatchesCourse(normalizeFeedback(item.data()), course))
      .map(item => deleteDoc(doc(db, "feedbackData", item.id)))
  );

  return { synced: true, courses: nextCourses, feedback };
}

export async function deleteFeedbackEntriesForStudent(studentId) {
  const feedback = removeLocalFeedbackForStudent(studentId);

  if (!db) {
    return { synced: false, feedback };
  }

  const feedbackSnapshot = await getDocs(collection(db, "feedbackData"));
  await Promise.all(
    feedbackSnapshot.docs
      .filter(item => feedbackMatchesStudent(normalizeFeedback(item.data()), studentId))
      .map(item => deleteDoc(doc(db, "feedbackData", item.id)))
  );

  return { synced: true, feedback };
}
