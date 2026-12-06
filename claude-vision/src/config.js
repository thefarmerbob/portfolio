// All tunable constants live here.

// MediaPipe labels handedness as if the image were mirrored; on a raw webcam feed the
// user's right hand comes back as 'Left'. Flip to 'Right' if colours show swapped.
export const RIGHT_HAND_LABEL = 'Left';

// Learn matching. Distances are in palm lengths (shape) and face widths (pos).
export const POS_WEIGHT = 0.5;        // how much hand position counts vs hand shape
export const MATCH_THRESHOLD = 0.45;  // worst-point error (palm lengths) + pos term below this = matched
export const KEYFRAMES = 4;           // key moments per sign the user must hit in order
export const HOLD_FRAMES = 6;         // consecutive matching frames to pass a keyframe
export const BONE_OK = 0.2;           // per-bone error below this = green
export const BONE_WARN = 0.4;         // below this = orange, above = red
export const MISSING_HAND_COST = 10;  // distance charged when a required hand isn't visible

// Gaze (webcam eye tracking).
export const GAZE_RIDGE = 1e-3;       // regularisation for the calibration fit
export const GAZE_SMOOTHING = 0.15;   // EMA alpha: lower = steadier but laggier dot
export const GAZE_FEATURE_FRAMES = 4;  // average eye readings over this many frames before predicting
export const CALIB_KEEP = 0.7;        // per calibration dot, keep this share of frames closest to the dot's median
export const CALIB_MIN_DOTS = 6;      // calibration dots needed to fit
export const CALIB_MIN_SAMPLES = 2;   // good frames needed per dot
export const GAZE_COLOR = '#22d3ee';  // gaze dot on screen and Gojo's eyes in the camera
export const GAZE_ALPHA = 0.85;

// Gesture commands.
export const GESTURE_THRESHOLD = 0.45;     // worst-point shape error (palm lengths) to count as a match
export const GESTURE_HOLD_MS = 300;        // hold this long to fire
export const GESTURE_COOLDOWN_MS = 1200;   // min time between fires (short so repeat-to-close, then ask again, feels quick)
export const GESTURE_RELEASE_MS = 250;     // hand must be gone this long to count as released

// Claude (main process only).
export const CLAUDE_MODEL = 'claude-opus-5-5';
export const CLAUDE_EFFORT = 'low';   // quick answers for the bubble
export const MAX_TOKENS = 4000;       // short answers; includes thinking
export const CROP_W = 900;            // zoom area around the gaze point, in screen points
export const CROP_H = 600;
export const MAX_IMAGE_EDGE = 1568;   // downscale images to this long edge before sending

// Ask by voice (local Whisper).
export const VOICE_SPEECH_RMS = 0.02;     // mic level that counts as speech
export const VOICE_SILENCE_MS = 1500;     // quiet this long after speaking = question finished
export const VOICE_NO_SPEECH_MS = 8000;   // give up if nothing is said
export const VOICE_MAX_MS = 30000;        // hard stop
export const VOICE_SAMPLE_RATE = 16000;   // what Whisper expects

// Reading answers aloud (macOS `say`, best installed voice per language).
export const SAY_RATE_WPM = 190;
