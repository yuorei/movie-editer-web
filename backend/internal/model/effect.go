package model

type EffectType string

const (
	EffectBrightness EffectType = "brightness"
	EffectContrast   EffectType = "contrast"
	EffectSaturation EffectType = "saturation"
	EffectSepia      EffectType = "sepia"
	EffectMonochrome EffectType = "monochrome"
	EffectCrop       EffectType = "crop"
	EffectRotate     EffectType = "rotate"
	EffectChromaKey  EffectType = "chromakey"
	EffectBlur       EffectType = "blur"
)

type Effect struct {
	ID         string            `json:"id"`
	Type       EffectType        `json:"type"`
	Parameters map[string]any    `json:"parameters"`
	Enabled    bool              `json:"enabled"`
}
