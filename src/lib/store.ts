import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  buildSafeStudentId,
  CLASS_OPTIONS,
  ClassName,
  EntryType,
  normalizeArabicName,
  POINTS_PER_QUESTION,
  Stage,
  StageAnswerRecord,
  StudentRecord,
  TOTAL_STAGES,
  UNIT_TOTALS,
} from '../types';
import { db, handleFirestoreError, OperationType } from './firebase';

const STUDENTS_COL = 'students';
const ANSWERS_SUB = 'answers';

function tsToIso(val: unknown): string {
  if (val instanceof Timestamp) {
    return val.toDate().toISOString();
  }
  if (typeof val === 'string') {
    return val;
  }
  return new Date().toISOString();
}

function mapStudentDoc(id: string, data: Record<string, unknown>): StudentRecord {
  return {
    studentId: typeof data.studentId === 'string' ? data.studentId : id,
    name: typeof data.name === 'string' ? data.name : '',
    normalizedName: typeof data.normalizedName === 'string' ? data.normalizedName : '',
    className: (data.className as ClassName) || '2م/أ',
    entryType: (data.entryType as EntryType) || 'student',
    answeredCount: Number(data.answeredCount) || 0,
    correctCount: Number(data.correctCount) || 0,
    points: Number(data.points) || 0,
    completedStagesCount: Number(data.completedStagesCount) || 0,
    videoAnswered: Number(data.videoAnswered) || 0,
    videoCorrect: Number(data.videoCorrect) || 0,
    videoCompleted: Boolean(data.videoCompleted),
    infographicAnswered: Number(data.infographicAnswered) || 0,
    infographicCorrect: Number(data.infographicCorrect) || 0,
    infographicCompleted: Boolean(data.infographicCompleted),
    pythonAnswered: Number(data.pythonAnswered) || 0,
    pythonCorrect: Number(data.pythonCorrect) || 0,
    pythonCompleted: Boolean(data.pythonCompleted),
    allCompleted: Boolean(data.allCompleted),
    startedAt: tsToIso(data.startedAt),
    updatedAt: tsToIso(data.updatedAt),
    completedAt: data.completedAt ? tsToIso(data.completedAt) : null,
  };
}

function mapStageAnswerDoc(id: string, data: Record<string, unknown>): StageAnswerRecord {
  return {
    stageId: typeof data.stageId === 'string' ? data.stageId : id,
    studentId: typeof data.studentId === 'string' ? data.studentId : '',
    unitId: (data.unitId as StageAnswerRecord['unitId']) || 'video',
    lessonNumber: Number(data.lessonNumber) || 1,
    lessonTitle: typeof data.lessonTitle === 'string' ? data.lessonTitle : '',
    totalQuestions: Number(data.totalQuestions) || 0,
    correctCount: Number(data.correctCount) || 0,
    points: Number(data.points) || 0,
    responses: (data.responses as Record<string, number>) || {},
    submittedAt: tsToIso(data.submittedAt),
  };
}

export async function findOrCreateStudent(
  rawName: string,
  className: ClassName,
  entryType: EntryType
): Promise<{ student: StudentRecord; resumed: boolean }> {
  const cleanName = rawName.trim().replace(/\s+/g, ' ').slice(0, 80);
  const normalizedName = normalizeArabicName(cleanName);

  try {
    const q = query(
      collection(db, STUDENTS_COL),
      where('normalizedName', '==', normalizedName),
      where('className', '==', className),
      limit(1)
    );
    const snap = await getDocs(q);
    if (!snap.empty) {
      const existingDoc = snap.docs[0];
      return {
        student: mapStudentDoc(existingDoc.id, existingDoc.data() as Record<string, unknown>),
        resumed: true,
      };
    }

    const studentId = buildSafeStudentId(cleanName, className);
    const studentRef = doc(db, STUDENTS_COL, studentId);
    const payload = {
      studentId,
      name: cleanName,
      normalizedName,
      className,
      entryType,
      answeredCount: 0,
      correctCount: 0,
      points: 0,
      completedStagesCount: 0,
      videoAnswered: 0,
      videoCorrect: 0,
      videoCompleted: false,
      infographicAnswered: 0,
      infographicCorrect: 0,
      infographicCompleted: false,
      pythonAnswered: 0,
      pythonCorrect: 0,
      pythonCompleted: false,
      allCompleted: false,
      startedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(studentRef, payload);

    const nowIso = new Date().toISOString();
    return {
      student: {
        ...payload,
        startedAt: nowIso,
        updatedAt: nowIso,
        completedAt: null,
      },
      resumed: false,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, STUDENTS_COL);
  }
}

export async function fetchStudentById(studentId: string): Promise<StudentRecord | null> {
  try {
    const snap = await getDoc(doc(db, STUDENTS_COL, studentId));
    if (!snap.exists()) return null;
    return mapStudentDoc(snap.id, snap.data() as Record<string, unknown>);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `${STUDENTS_COL}/${studentId}`);
  }
}

export async function fetchStudentStageAnswers(
  studentId: string
): Promise<Record<string, StageAnswerRecord>> {
  const path = `${STUDENTS_COL}/${studentId}/${ANSWERS_SUB}`;
  try {
    const q = query(collection(db, path), limit(20));
    const snap = await getDocs(q);
    const map: Record<string, StageAnswerRecord> = {};
    snap.docs.forEach((d) => {
      map[d.id] = mapStageAnswerDoc(d.id, d.data() as Record<string, unknown>);
    });
    return map;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function submitStageAnswersAtomic(params: {
  student: StudentRecord;
  stage: Stage;
  responses: Record<string, number>;
  existingAnswers: Record<string, StageAnswerRecord>;
}): Promise<{ updatedStudent: StudentRecord; stageAnswer: StageAnswerRecord }> {
  const { student, stage, responses, existingAnswers } = params;

  if (student.allCompleted) {
    throw new Error('لا يمكن التعديل بعد إكمال جميع مراحل الرحلة.');
  }
  if (existingAnswers[stage.id]) {
    throw new Error('تم تسليم هذه المرحلة مسبقاً ولا يمكن تعديل إجاباتها.');
  }

  let stageCorrect = 0;
  const cleanResponses: Record<string, number> = {};
  stage.questions.forEach((q) => {
    const chosen = responses[q.id];
    if (typeof chosen === 'number' && chosen >= 0 && chosen < q.options.length) {
      cleanResponses[q.id] = chosen;
      if (chosen === q.correctIndex) {
        stageCorrect += 1;
      }
    }
  });

  const stagePoints = stageCorrect * POINTS_PER_QUESTION;
  const allAnswersAfter: Record<string, { unitId: string; totalQuestions: number; correctCount: number }> = {};

  Object.values(existingAnswers).forEach((ans) => {
    allAnswersAfter[ans.stageId] = {
      unitId: ans.unitId,
      totalQuestions: ans.totalQuestions,
      correctCount: ans.correctCount,
    };
  });
  allAnswersAfter[stage.id] = {
    unitId: stage.unitId,
    totalQuestions: stage.questions.length,
    correctCount: stageCorrect,
  };

  let videoAnswered = 0;
  let videoCorrect = 0;
  let videoStagesDone = 0;
  let infographicAnswered = 0;
  let infographicCorrect = 0;
  let infographicStagesDone = 0;
  let pythonAnswered = 0;
  let pythonCorrect = 0;
  let pythonStagesDone = 0;

  Object.values(allAnswersAfter).forEach((item) => {
    if (item.unitId === 'video') {
      videoAnswered += item.totalQuestions;
      videoCorrect += item.correctCount;
      videoStagesDone += 1;
    } else if (item.unitId === 'infographic') {
      infographicAnswered += item.totalQuestions;
      infographicCorrect += item.correctCount;
      infographicStagesDone += 1;
    } else if (item.unitId === 'python') {
      pythonAnswered += item.totalQuestions;
      pythonCorrect += item.correctCount;
      pythonStagesDone += 1;
    }
  });

  const completedStagesCount = videoStagesDone + infographicStagesDone + pythonStagesDone;
  const answeredCount = videoAnswered + infographicAnswered + pythonAnswered;
  const correctCount = videoCorrect + infographicCorrect + pythonCorrect;
  const points = correctCount * POINTS_PER_QUESTION;

  const videoCompleted = videoStagesDone >= UNIT_TOTALS.video.stages;
  const infographicCompleted = infographicStagesDone >= UNIT_TOTALS.infographic.stages;
  const pythonCompleted = pythonStagesDone >= UNIT_TOTALS.python.stages;
  const allCompleted = completedStagesCount >= TOTAL_STAGES;

  const batch = writeBatch(db);
  const answerRef = doc(db, STUDENTS_COL, student.studentId, ANSWERS_SUB, stage.id);
  const studentRef = doc(db, STUDENTS_COL, student.studentId);

  const stagePayload = {
    stageId: stage.id,
    studentId: student.studentId,
    unitId: stage.unitId,
    lessonNumber: stage.lessonNumber,
    lessonTitle: stage.title.slice(0, 120),
    totalQuestions: stage.questions.length,
    correctCount: stageCorrect,
    points: stagePoints,
    responses: cleanResponses,
    submittedAt: serverTimestamp(),
  };

  const studentUpdatePayload: Record<string, unknown> = {
    answeredCount,
    correctCount,
    points,
    completedStagesCount,
    videoAnswered,
    videoCorrect,
    videoCompleted,
    infographicAnswered,
    infographicCorrect,
    infographicCompleted,
    pythonAnswered,
    pythonCorrect,
    pythonCompleted,
    allCompleted,
    updatedAt: serverTimestamp(),
  };

  if (allCompleted) {
    studentUpdatePayload.completedAt = serverTimestamp();
  }

  batch.set(answerRef, stagePayload);
  batch.update(studentRef, studentUpdatePayload);

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `${STUDENTS_COL}/${student.studentId}/${ANSWERS_SUB}/${stage.id}`);
  }

  const nowIso = new Date().toISOString();
  return {
    updatedStudent: {
      ...student,
      answeredCount,
      correctCount,
      points,
      completedStagesCount,
      videoAnswered,
      videoCorrect,
      videoCompleted,
      infographicAnswered,
      infographicCorrect,
      infographicCompleted,
      pythonAnswered,
      pythonCorrect,
      pythonCompleted,
      allCompleted,
      updatedAt: nowIso,
      completedAt: allCompleted ? nowIso : student.completedAt,
    },
    stageAnswer: {
      stageId: stage.id,
      studentId: student.studentId,
      unitId: stage.unitId,
      lessonNumber: stage.lessonNumber,
      lessonTitle: stage.title,
      totalQuestions: stage.questions.length,
      correctCount: stageCorrect,
      points: stagePoints,
      responses: cleanResponses,
      submittedAt: nowIso,
    },
  };
}

export function subscribeAllStudents(
  onData: (students: StudentRecord[]) => void,
  onError?: (err: Error) => void
): () => void {
  const q = query(
    collection(db, STUDENTS_COL),
    where('className', 'in', [...CLASS_OPTIONS]),
    limit(300)
  );
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs.map((d) =>
        mapStudentDoc(d.id, d.data() as Record<string, unknown>)
      );
      list.sort((a, b) => {
        if (b.points !== a.points) return b.points - a.points;
        if (b.correctCount !== a.correctCount) return b.correctCount - a.correctCount;
        if (b.completedStagesCount !== a.completedStagesCount) {
          return b.completedStagesCount - a.completedStagesCount;
        }
        return a.updatedAt.localeCompare(b.updatedAt);
      });
      onData(list);
    },
    (error) => {
      if (onError) {
        onError(error);
      } else {
        handleFirestoreError(error, OperationType.LIST, STUDENTS_COL);
      }
    }
  );
}

export async function transferStudentClass(
  studentId: string,
  newClassName: ClassName
): Promise<void> {
  const path = `${STUDENTS_COL}/${studentId}`;
  try {
    await updateDoc(doc(db, STUDENTS_COL, studentId), {
      className: newClassName,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteStudentWithAllAnswers(studentId: string): Promise<void> {
  const path = `${STUDENTS_COL}/${studentId}`;
  try {
    const answersSnap = await getDocs(
      query(collection(db, STUDENTS_COL, studentId, ANSWERS_SUB), limit(30))
    );
    const batch = writeBatch(db);
    answersSnap.docs.forEach((ansDoc) => {
      batch.delete(ansDoc.ref);
    });
    batch.delete(doc(db, STUDENTS_COL, studentId));
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function removeDuplicateStudents(
  students: StudentRecord[]
): Promise<{ deletedCount: number; keptCount: number }> {
  const groups = new Map<string, StudentRecord[]>();
  students.forEach((stu) => {
    const key = `${stu.normalizedName}__${stu.className}`;
    const arr = groups.get(key) || [];
    arr.push(stu);
    groups.set(key, arr);
  });

  const toDelete: StudentRecord[] = [];
  let keptCount = 0;

  groups.forEach((records) => {
    if (records.length <= 1) {
      keptCount += records.length;
      return;
    }
    const sorted = [...records].sort((a, b) => {
      if (b.points !== a.points) return b.points - a.points;
      if (b.completedStagesCount !== a.completedStagesCount) {
        return b.completedStagesCount - a.completedStagesCount;
      }
      if (b.answeredCount !== a.answeredCount) return b.answeredCount - a.answeredCount;
      return a.startedAt.localeCompare(b.startedAt);
    });
    keptCount += 1;
    toDelete.push(...sorted.slice(1));
  });

  for (const dup of toDelete) {
    await deleteStudentWithAllAnswers(dup.studentId);
  }

  return { deletedCount: toDelete.length, keptCount };
}

export function findDuplicateGroups(students: StudentRecord[]): Set<string> {
  const counts = new Map<string, number>();
  students.forEach((stu) => {
    const key = `${stu.normalizedName}__${stu.className}`;
    counts.set(key, (counts.get(key) || 0) + 1);
  });
  const dupIds = new Set<string>();
  students.forEach((stu) => {
    const key = `${stu.normalizedName}__${stu.className}`;
    if ((counts.get(key) || 0) > 1) {
      dupIds.add(stu.studentId);
    }
  });
  return dupIds;
}
