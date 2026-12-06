import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { ACTIVATION_COPY } from "@/lib/activation-copy";
import { ELIGIBILITY_COPY } from "@/lib/eligibility-copy";
import { ACTIVATION_PENDING_COPY } from "@/content/plot-activation-copy";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { completeActivationWalkthrough } from "@/lib/activation/walkthrough";
import {
  fetchActivationQuiz,
  submitActivationQuiz,
  type ActivationQuizPayload,
  type QuizAnswersMap,
} from "@/lib/activation/quiz";
import {
  applyProfileSnapshotPrefill,
  fetchActivationProfile,
  fetchProfileAvatarPresets,
  saveActivationProfile,
  type ActivationProfile,
  type ProfileAvatarPreset,
} from "@/lib/activation/profile";
import {
  SELECTABLE_PROFILE_RACE_ID,
  copyPresetsAsAvatarRows,
  firstSelectableAvatarId,
  mergeApiAvatarsWithCopyPresets,
  normalizeProfileForForm,
  raceOptionApiId,
} from "@/lib/activation/profile-selectable";
import { Badge } from "@/components/ui/badge";
import {
  acceptActivationTerms,
  defaultActivationTermsVersion,
  fetchActivationTermsVersion,
} from "@/lib/activation/terms";

type StepProps = {
  onProgress: () => void;
  onWalkthroughBack?: () => void;
};

const WALKTHROUGH_SECTIONS = [
  ELIGIBILITY_COPY.walkthrough.sarakt,
  ELIGIBILITY_COPY.walkthrough.paths,
  ELIGIBILITY_COPY.walkthrough.walletSafety,
  ELIGIBILITY_COPY.walkthrough.activation,
] as const;

export function ActivationWalkthroughQuizStep({ onProgress, onWalkthroughBack }: StepProps) {
  const [sectionIndex, setSectionIndex] = useState(0);
  const [walkthroughBusy, setWalkthroughBusy] = useState(false);
  const [walkthroughDone, setWalkthroughDone] = useState(false);
  const [quizLoad, setQuizLoad] = useState<"idle" | "loading" | "ok" | "unavailable">("idle");
  const [quiz, setQuiz] = useState<ActivationQuizPayload | null>(null);
  const [answers, setAnswers] = useState<QuizAnswersMap>({});
  const [quizBusy, setQuizBusy] = useState(false);
  const [quizMessage, setQuizMessage] = useState<string | null>(null);

  useEffect(() => {
    setQuizLoad("loading");
    void fetchActivationQuiz().then((r) => {
      if (r.status === "ok") {
        setQuiz(r.data);
        setQuizLoad("ok");
      } else {
        setQuizLoad("unavailable");
      }
    });
  }, []);

  const finishWalkthrough = async () => {
    setWalkthroughBusy(true);
    setQuizMessage(null);
    const res = await completeActivationWalkthrough();
    setWalkthroughBusy(false);
    if (res.status === "ok" || res.status === "unavailable") {
      setWalkthroughDone(true);
      return;
    }
    setQuizMessage(res.message ?? "Could not save walkthrough progress.");
  };

  const submitQuiz = async () => {
    if (!quiz) return;
    setQuizBusy(true);
    setQuizMessage(null);
    const res = await submitActivationQuiz(answers);
    setQuizBusy(false);
    if (res.status === "walkthrough_required") {
      setWalkthroughDone(false);
      setSectionIndex(0);
      setQuizMessage(ELIGIBILITY_COPY.tasks.walkthrough_quiz_passed.pending);
      onWalkthroughBack?.();
      return;
    }
    if (res.status === "ok" && res.passed) {
      onProgress();
      return;
    }
    if (res.status === "ok" && !res.passed) {
      setQuizMessage(
        `${ELIGIBILITY_COPY.tasks.walkthrough_quiz_passed.pending} (${res.correctCount}/${res.total})`,
      );
      return;
    }
    if (res.status === "unavailable") {
      onProgress();
      return;
    }
    if (res.status === "error") {
      setQuizMessage(res.message ?? ELIGIBILITY_COPY.tasks.walkthrough_quiz_passed.pending);
    }
  };

  const section = WALKTHROUGH_SECTIONS[sectionIndex];

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">{ELIGIBILITY_COPY.intro.title}</CardTitle>
        <CardDescription>{ELIGIBILITY_COPY.intro.body}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {!walkthroughDone && section && (
          <div className="space-y-3 text-sm">
            <p className="font-medium">{section.title}</p>
            <p className="text-muted-foreground">{section.body}</p>
            {sectionIndex < WALKTHROUGH_SECTIONS.length - 1 ? (
              <Button onClick={() => setSectionIndex((i) => i + 1)}>{section.cta}</Button>
            ) : (
              <Button disabled={walkthroughBusy} onClick={() => void finishWalkthrough()}>
                {walkthroughBusy ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin mr-2" />
                    {section.cta}
                  </>
                ) : (
                  section.cta
                )}
              </Button>
            )}
          </div>
        )}

        {walkthroughDone && quizLoad === "unavailable" && (
          <>
            <Alert>
              <AlertDescription>{ELIGIBILITY_COPY.tasks.walkthrough_quiz_passed.pending}</AlertDescription>
            </Alert>
            <Button onClick={onProgress}>Continue</Button>
          </>
        )}

        {walkthroughDone && quizLoad === "ok" && quiz && (
          <div className="space-y-4 border-t pt-4">
            <div>
              <h3 className="font-medium">{ELIGIBILITY_COPY.tasks.walkthrough_quiz_passed.name}</h3>
              <p className="text-sm text-muted-foreground">{ELIGIBILITY_COPY.quiz.intro}</p>
            </div>
            {quiz.questions.map((q) => (
              <div key={q.id} className="space-y-2">
                <Label>{q.prompt}</Label>
                <Select
                  value={answers[q.id] ?? ""}
                  onValueChange={(v) => setAnswers((prev) => ({ ...prev, [q.id]: v }))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select an answer" />
                  </SelectTrigger>
                  <SelectContent>
                    {q.options.map((o) => (
                      <SelectItem key={o.id} value={o.id}>
                        {o.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            ))}
            {quizMessage && (
              <Alert variant="destructive">
                <AlertDescription>{quizMessage}</AlertDescription>
              </Alert>
            )}
            <Button disabled={quizBusy} onClick={() => void submitQuiz()}>
              {quizBusy ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  Submit answers
                </>
              ) : (
                "Submit answers"
              )}
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

const EMPTY_PROFILE: ActivationProfile = {
  displayName: "",
  race: SELECTABLE_PROFILE_RACE_ID,
  avatar: "",
};

export function ActivationProfileStep({ onProgress }: StepProps) {
  const [profile, setProfile] = useState<ActivationProfile>(EMPTY_PROFILE);
  const [avatars, setAvatars] = useState<ProfileAvatarPreset[]>([]);
  const [avatarsLoading, setAvatarsLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    void fetchActivationProfile().then((prof) => {
      if (prof.status === "ok") {
        setProfile((p) => normalizeProfileForForm(applyProfileSnapshotPrefill(p, prof.data)));
      }
    });
    void fetchProfileAvatarPresets().then((av) => {
      const merged =
        av.status === "ok" && av.data.length > 0
          ? mergeApiAvatarsWithCopyPresets(av.data)
          : copyPresetsAsAvatarRows();
      setAvatars(merged);
      const defaultAvatar = firstSelectableAvatarId(merged);
      setProfile((p) => {
        const next = normalizeProfileForForm(p);
        if (!next.avatar && defaultAvatar) {
          return { ...next, avatar: defaultAvatar };
        }
        return next;
      });
      setAvatarsLoading(false);
    });
  }, []);

  const save = async () => {
    setBusy(true);
    setMessage(null);
    const res = await saveActivationProfile(profile);
    setBusy(false);
    if (res.status === "ok" || res.status === "unavailable") {
      onProgress();
      return;
    }
    setMessage(res.message ?? "Could not save profile.");
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">{ELIGIBILITY_COPY.tasks.profile_complete.name}</CardTitle>
        <CardDescription>{ELIGIBILITY_COPY.tasks.profile_complete.description}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="displayName">Display name</Label>
          <Input
            id="displayName"
            value={profile.displayName}
            onChange={(e) => setProfile((p) => ({ ...p, displayName: e.target.value }))}
          />
        </div>
        <div className="space-y-2">
          <Label>{ELIGIBILITY_COPY.races.label}</Label>
          <p className="text-xs text-muted-foreground">{ELIGIBILITY_COPY.races.finishHelper}</p>
          <Select
            value={profile.race}
            onValueChange={(v) => {
              if (v !== SELECTABLE_PROFILE_RACE_ID) return;
              setProfile((p) => ({ ...p, race: SELECTABLE_PROFILE_RACE_ID }));
            }}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {ELIGIBILITY_COPY.races.options.map((option) => {
                const apiId = raceOptionApiId(option.id);
                if (!apiId) return null;
                const isDisabled =
                  option.selectable === false ||
                  ("disabled" in option && option.disabled === true);
                return (
                  <SelectItem key={option.id} value={apiId} disabled={isDisabled}>
                    <span className="flex items-center gap-2">
                      <span>{option.name}</span>
                      {"badge" in option && option.badge ? (
                        <Badge variant="secondary" className="text-[10px] font-normal">
                          {option.badge}
                        </Badge>
                      ) : null}
                    </span>
                  </SelectItem>
                );
              })}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label>{ACTIVATION_COPY.avatarPicker.title}</Label>
          <p className="text-xs text-muted-foreground">{ACTIVATION_COPY.avatarPicker.helper}</p>
          {avatars.some((a) => a.laterPhase) && (
            <p className="text-xs text-muted-foreground">{ACTIVATION_COPY.avatarPicker.laterPhaseHelper}</p>
          )}
          {avatarsLoading ? (
            <p className="text-sm text-muted-foreground">{ACTIVATION_COPY.avatarPicker.loading}</p>
          ) : avatars.length === 0 ? (
            <p className="text-sm text-muted-foreground">{ACTIVATION_COPY.avatarPicker.empty}</p>
          ) : (
            <Select
              value={profile.avatar}
              onValueChange={(v) => {
                const row = avatars.find((a) => a.id === v);
                if (row?.laterPhase || row?.disabled || row?.selectable === false) return;
                setProfile((p) => ({ ...p, avatar: v }));
              }}
            >
              <SelectTrigger>
                <SelectValue placeholder="Choose avatar" />
              </SelectTrigger>
              <SelectContent>
                {avatars.map((a) => {
                  const isDisabled = a.laterPhase === true || a.disabled === true || a.selectable === false;
                  return (
                    <SelectItem key={a.id} value={a.id} disabled={isDisabled}>
                      <span className="flex items-center gap-2">
                        <span>{a.label}</span>
                        {a.badge ? (
                          <Badge variant="secondary" className="text-[10px] font-normal">
                            {a.badge ?? ACTIVATION_COPY.avatarPicker.laterPhaseLabel}
                          </Badge>
                        ) : null}
                      </span>
                    </SelectItem>
                  );
                })}
              </SelectContent>
            </Select>
          )}
        </div>
        {message && (
          <Alert variant="destructive">
            <AlertDescription>{message}</AlertDescription>
          </Alert>
        )}
        <Button
          disabled={
            busy ||
            !profile.displayName.trim() ||
            profile.race !== SELECTABLE_PROFILE_RACE_ID ||
            !profile.avatar
          }
          onClick={() => void save()}
        >
          {busy ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin mr-2" />
              Save profile
            </>
          ) : (
            "Save profile"
          )}
        </Button>
      </CardContent>
    </Card>
  );
}

export function ActivationTermsStep({
  onProgress,
  onTermsRefetch,
}: StepProps & { onTermsRefetch?: () => void }) {
  const [termsVersion, setTermsVersion] = useState(defaultActivationTermsVersion());
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    void fetchActivationTermsVersion().then((r) => {
      if (r.status === "ok") setTermsVersion(r.data.termsVersion);
    });
  }, []);

  const accept = async () => {
    setBusy(true);
    setMessage(null);
    const res = await acceptActivationTerms(termsVersion);
    setBusy(false);
    if (res.status === "ok") {
      onProgress();
      return;
    }
    if (res.status === "terms_version_mismatch") {
      setMessage(ACTIVATION_PENDING_COPY.termsVersionMismatch);
      const refreshed = await fetchActivationTermsVersion();
      if (refreshed.status === "ok") setTermsVersion(refreshed.data.termsVersion);
      onTermsRefetch?.();
      return;
    }
    if (res.status === "unavailable") {
      onProgress();
      return;
    }
    setMessage(res.message ?? ACTIVATION_COPY.errors.notConfigured);
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">{ELIGIBILITY_COPY.tasks.activation_terms_accepted.name}</CardTitle>
        <CardDescription>{ELIGIBILITY_COPY.tasks.activation_terms_accepted.description}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {message && (
          <Alert variant="destructive">
            <AlertDescription>{message}</AlertDescription>
          </Alert>
        )}
        <Button disabled={busy} onClick={() => void accept()}>
          {busy ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin mr-2" />
              Accept activation terms
            </>
          ) : (
            "Accept activation terms"
          )}
        </Button>
      </CardContent>
    </Card>
  );
}