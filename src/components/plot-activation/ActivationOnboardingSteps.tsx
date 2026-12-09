import { useCallback, useEffect, useState } from "react";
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
import { cn } from "@/lib/utils";
import { completeActivationWalkthrough } from "@/lib/activation/walkthrough";
import {
  fetchActivationQuiz,
  submitActivationQuiz,
  type ActivationQuizPayload,
  type QuizAnswersMap,
} from "@/lib/activation/quiz";
import {
  fetchActivationProfile,
  fetchProfileAvatars,
  fetchProfileRaces,
  saveActivationProfile,
  type ActivationProfile,
  type ProfileAvatarOption,
  type ProfileRaceOption,
} from "@/lib/activation/profile";
import {
  isAvatarEnabled,
  isRaceEnabled,
  reconcileProfileWithServerOptions,
} from "@/lib/activation/profile-selectable";
import {
  acceptActivationTerms,
  defaultActivationTermsVersion,
  fetchActivationTermsVersion,
} from "@/lib/activation/terms";

type StepProps = {
  onProgress: () => void;
  onWalkthroughBack?: () => void;
  onTasksRefetch?: () => void;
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
  race: "",
  avatar: "",
};

type ProfileOptionsLoadState = "loading" | "ready" | "registry_unavailable";

export function ActivationProfileStep({ onProgress, onTasksRefetch }: StepProps) {
  const [profile, setProfile] = useState<ActivationProfile>(EMPTY_PROFILE);
  const [races, setRaces] = useState<ProfileRaceOption[]>([]);
  const [avatars, setAvatars] = useState<ProfileAvatarOption[]>([]);
  const [optionsLoad, setOptionsLoad] = useState<ProfileOptionsLoadState>("loading");
  const [savedChoiceDisabled, setSavedChoiceDisabled] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const loadOptions = useCallback(async () => {
    setOptionsLoad("loading");
    setMessage(null);
    const [racesRes, avatarsRes, profileRes] = await Promise.all([
      fetchProfileRaces(),
      fetchProfileAvatars(),
      fetchActivationProfile(),
    ]);

    if (
      racesRes.status === "registry_unconfigured" ||
      avatarsRes.status === "registry_unconfigured" ||
      racesRes.status === "unavailable" ||
      avatarsRes.status === "unavailable"
    ) {
      setOptionsLoad("registry_unavailable");
      setRaces([]);
      setAvatars([]);
      return;
    }

    setRaces(racesRes.data);
    setAvatars(avatarsRes.data);
    const snapshot = profileRes.status === "ok" ? profileRes.data : null;
    const reconciled = reconcileProfileWithServerOptions(snapshot, racesRes.data, avatarsRes.data);
    setSavedChoiceDisabled(reconciled.savedRaceDisabled || reconciled.savedAvatarDisabled);
    setProfile(reconciled.profile);
    setOptionsLoad("ready");
  }, []);

  useEffect(() => {
    void loadOptions();
  }, [loadOptions]);

  const save = async () => {
    setBusy(true);
    setMessage(null);
    const res = await saveActivationProfile(profile, { races, avatars });
    setBusy(false);
    if (res.status === "registry_unconfigured" || res.status === "unavailable") {
      setOptionsLoad("registry_unavailable");
      setMessage(ACTIVATION_PENDING_COPY.profileOptionsUnavailable);
      return;
    }
    if (res.status === "race_disabled" || res.status === "avatar_disabled") {
      setMessage(res.message);
      await loadOptions();
      return;
    }
    if (res.status === "ok") {
      onTasksRefetch?.();
      onProgress();
      return;
    }
    setMessage(res.message ?? "Could not save profile.");
  };

  const formValid =
    profile.displayName.trim().length > 0 &&
    isRaceEnabled(races, profile.race) &&
    isAvatarEnabled(avatars, profile.avatar);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">{ELIGIBILITY_COPY.tasks.profile_complete.name}</CardTitle>
        <CardDescription>{ELIGIBILITY_COPY.tasks.profile_complete.description}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {optionsLoad === "registry_unavailable" && (
          <Alert>
            <AlertDescription>{ACTIVATION_PENDING_COPY.profileOptionsUnavailable}</AlertDescription>
            <Button variant="outline" size="sm" className="mt-3" onClick={() => void loadOptions()}>
              Try again
            </Button>
          </Alert>
        )}

        {optionsLoad === "loading" && (
          <p className="text-sm text-muted-foreground flex items-center gap-2">
            <Loader2 className="h-4 w-4 animate-spin" />
            {ACTIVATION_COPY.avatarPicker.loading}
          </p>
        )}

        {optionsLoad === "ready" && (
          <>
            {savedChoiceDisabled && (
              <Alert>
                <AlertDescription>{ACTIVATION_PENDING_COPY.profileSavedChoiceDisabled}</AlertDescription>
              </Alert>
            )}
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
              <ul className="space-y-2" role="listbox" aria-label={ELIGIBILITY_COPY.races.label}>
                {races.map((race) => {
                  const selected = profile.race === race.id && race.enabled;
                  return (
                    <li key={race.id}>
                      <button
                        type="button"
                        disabled={!race.enabled}
                        aria-selected={selected}
                        onClick={() => {
                          if (!race.enabled) return;
                          setProfile((p) => ({ ...p, race: race.id }));
                        }}
                        className={cn(
                          "w-full flex items-center justify-between gap-2 rounded-lg border p-3 text-left text-sm transition",
                          !race.enabled && "cursor-not-allowed opacity-50 bg-muted/50",
                          selected && "border-primary ring-1 ring-primary",
                        )}
                      >
                        <span>{race.label}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
            <div className="space-y-2">
              <Label>{ACTIVATION_COPY.avatarPicker.title}</Label>
              <p className="text-xs text-muted-foreground">{ACTIVATION_COPY.avatarPicker.helper}</p>
              {avatars.length === 0 ? (
                <p className="text-sm text-muted-foreground">{ACTIVATION_COPY.avatarPicker.empty}</p>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {avatars.map((avatar) => {
                    const selected = profile.avatar === avatar.id && avatar.enabled;
                    return (
                      <button
                        key={avatar.id}
                        type="button"
                        disabled={!avatar.enabled}
                        onClick={() => {
                          if (!avatar.enabled) return;
                          setProfile((p) => ({ ...p, avatar: avatar.id }));
                        }}
                        className={cn(
                          "relative rounded-lg border overflow-hidden text-left transition aspect-square",
                          !avatar.enabled && "cursor-not-allowed opacity-50",
                          selected && "ring-2 ring-primary border-primary",
                        )}
                      >
                        <img
                          src={avatar.imageUrl}
                          alt=""
                          className={cn(
                            "h-full w-full object-cover",
                            !avatar.enabled && "grayscale",
                          )}
                        />
                        {!avatar.enabled && (
                          <span className="absolute inset-x-0 bottom-0 bg-background/90 px-2 py-1 text-[10px] text-center text-muted-foreground">
                            {avatar.label}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </>
        )}

        {message && (
          <Alert variant="destructive">
            <AlertDescription>{message}</AlertDescription>
          </Alert>
        )}
        <Button disabled={busy || optionsLoad !== "ready" || !formValid} onClick={() => void save()}>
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