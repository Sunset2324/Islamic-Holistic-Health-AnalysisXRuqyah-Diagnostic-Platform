import { useCallback, useEffect, useMemo, useState } from 'react';
import EmergencyFooter from '@/components/common/Emergencyfooters';
import LandingPage from '@/components/landing/LandingPage';
import SavedSubmissionBanner from '@/components/landing/SavedSubmissionBanner';
import SubmissionPanel from '@/components/dashboard/SubmissionPanel';
import StaffApp from '@/components/staff/StaffApp';
import PatientIntakeForm from '@/components/intake/PatientIntakeForm';
import AnalysisLoader from '@/components/questionnaire/AnalysisLoader';
import QuestionnaireScreen from '@/components/questionnaire/QuestionnaireScreen';
import ResultDashboard from '@/components/dashboard/ResultDashboard';
import type { IndicatorId } from '@/data/indicators';
import { buildPayload } from '@/lib/api';
import { useSubmission } from '@/lib/useSubmission';
import { computeAssessment, sanitizeTagSelections, type Answers, type TagSelection, type TagSelections } from '@/lib/Hhs';
import { assessRuqyah } from '@/lib/ruqyah';
import { hasContact, type PatientIntake } from '@/types/intake';

type Step = 'landing' | 'intake' | 'questionnaire' | 'loading' | 'dashboard';

function App() {
  // Dashboard staf (konsultan & admin) hanya di alamat rahasia /staf-<kode> (server menolak tebakan lain dengan 404).
  const isStaff = typeof window !== 'undefined' && window.location.pathname.startsWith('/staf-');
  const [step, setStep] = useState<Step>('landing');
  // Setiap pindah langkah, mulai dari atas halaman. Tanpa ini posisi gulir kuesioner terbawa ke halaman hasil
  // (di HP hasil terbuka hampir di dasar halaman) sehingga bagian kode konsultasi di atas tidak terlihat.
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
  }, [step]);
  const [patient, setPatient] = useState<PatientIntake | null>(null);
  const [answers, setAnswers] = useState<Answers>({});
  const [tagSelections, setTagSelections] = useState<TagSelections>({});
  const [startIndex, setStartIndex] = useState(0);
  const [assessmentDate, setAssessmentDate] = useState<Date | null>(null);

  const submission = useSubmission();

  const assessment = useMemo(() => computeAssessment(answers), [answers]);
  const ruqyah = useMemo(() => assessRuqyah(assessment), [assessment]);

  const handleAnswer = useCallback(
    (id: IndicatorId, value: number | null) => {
      const next: Answers = { ...answers, [id]: value };
      setAnswers(next);
      // Micro-Tags hanya berlaku untuk skor 1-2; bila skor berubah, tag yang tidak berlaku dibuang.
      setTagSelections((current) => sanitizeTagSelections(next, current));
    },
    [answers]
  );

  const handleTagsChange = useCallback((id: IndicatorId, selection: TagSelection) => {
    setTagSelections((current) => ({ ...current, [id]: selection }));
  }, []);

  const { save: saveSubmission, takeRestored, startNew } = submission;

  // Simpan ke server setelah analisis selesai. Gagal menyimpan tidak menghalangi hasil sementara tampil.
  const saveCurrent = useCallback(
    (options: { asNew?: boolean } = {}) => {
      if (!patient) return;
      void saveSubmission(() => buildPayload(patient, answers, tagSelections), options);
    },
    [patient, answers, tagSelections, saveSubmission]
  );

  const handleLoadingDone = useCallback(() => {
    setAssessmentDate(new Date());
    setStep('dashboard');
    saveCurrent();
  }, [saveCurrent]);

  function handleOpenSaved() {
    const data = takeRestored();
    if (!data) return;
    setPatient(data.intake);
    setAnswers(data.answers);
    setTagSelections(data.tagSelections);
    setAssessmentDate(new Date(data.updatedAt));
    setStep('dashboard');
  }

  function resetForm() {
    setPatient(null);
    setAnswers({});
    setTagSelections({});
    setStartIndex(0);
    setAssessmentDate(null);
  }

  function handleRestart() {
    resetForm();
    setStep('landing');
  }

  // Dari halaman awal selalu pengisian baru: data tersimpan sebelumnya tidak ditimpa.
  function handleStartNew() {
    resetForm();
    startNew();
    setStep('intake');
  }

  if (isStaff) return <StaffApp />;

  let screen;
  if (step === 'intake') {
    screen = (
      <PatientIntakeForm
        initial={patient}
        onBack={() => setStep('landing')}
        onSubmit={(intake) => {
          setPatient(intake);
          setStartIndex(0);
          setStep('questionnaire');
        }}
      />
    );
  } else if (step === 'questionnaire') {
    screen = (
      <QuestionnaireScreen
        key={startIndex}
        answers={answers}
        tagSelections={tagSelections}
        startIndex={startIndex}
        onAnswer={handleAnswer}
        onTagsChange={handleTagsChange}
        onBack={() => setStep('intake')}
        onComplete={() => setStep('loading')}
      />
    );
  } else if (step === 'loading') {
    screen = <AnalysisLoader onDone={handleLoadingDone} />;
  } else if (step === 'dashboard' && patient && assessmentDate) {
    screen = (
      <ResultDashboard
        patient={patient}
        assessment={assessment}
        ruqyah={ruqyah}
        answers={answers}
        tagSelections={tagSelections}
        assessmentDate={assessmentDate}
        onRestart={handleRestart}
        onEditData={() => setStep('intake')}
        submissionPanel={
          <SubmissionPanel
            submission={submission}
            onRetry={() => saveCurrent()}
            onSaveAsNew={() => saveCurrent({ asNew: true })}
            onDeleted={() => undefined}
          />
        }
        onCompleteAnswers={(indicatorIndex) => {
          setStartIndex(indicatorIndex);
          // Data lama tanpa email/telepon harus dilengkapi dulu agar bisa disimpan.
          setStep(hasContact(patient) ? 'questionnaire' : 'intake');
        }}
      />
    );
  } else {
    screen = (
      <LandingPage
        onStart={handleStartNew}
        banner={<SavedSubmissionBanner restore={submission.restore} onOpen={handleOpenSaved} />}
      />
    );
  }

  return (
    <>
      {screen}
      <EmergencyFooter />
    </>
  );
}

export default App;