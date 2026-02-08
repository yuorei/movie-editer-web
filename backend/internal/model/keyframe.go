package model

type EasingType string

const (
	EasingLinear    EasingType = "linear"
	EasingEaseIn    EasingType = "ease_in"
	EasingEaseOut   EasingType = "ease_out"
	EasingEaseInOut EasingType = "ease_in_out"
)

type Keyframe struct {
	ID       string     `json:"id"`
	Time     float64    `json:"time"`
	Property string     `json:"property"`
	Value    float64    `json:"value"`
	Easing   EasingType `json:"easing"`
}
