package model

type TransitionType string

const (
	TransitionFade       TransitionType = "fade"
	TransitionDissolve   TransitionType = "dissolve"
	TransitionWipeLeft   TransitionType = "wipe_left"
	TransitionWipeRight  TransitionType = "wipe_right"
	TransitionWipeUp     TransitionType = "wipe_up"
	TransitionWipeDown   TransitionType = "wipe_down"
	TransitionSlideLeft  TransitionType = "slide_left"
	TransitionSlideRight TransitionType = "slide_right"
	TransitionSlideUp    TransitionType = "slide_up"
	TransitionSlideDown  TransitionType = "slide_down"
)

type Transition struct {
	ID       string         `json:"id"`
	Type     TransitionType `json:"type"`
	Duration float64        `json:"duration"`
	ClipAID  string         `json:"clip_a_id"`
	ClipBID  string         `json:"clip_b_id"`
}
