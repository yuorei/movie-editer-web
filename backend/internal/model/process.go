package model

type TrimRequest struct {
	ProjectID string  `json:"project_id" binding:"required"`
	ClipID    string  `json:"clip_id" binding:"required"`
	Start     float64 `json:"start"`
	End       float64 `json:"end"`
}

type EffectRequest struct {
	ProjectID string     `json:"project_id" binding:"required"`
	ClipID    string     `json:"clip_id" binding:"required"`
	Effect    Effect     `json:"effect" binding:"required"`
}

type TransitionRequest struct {
	ProjectID  string     `json:"project_id" binding:"required"`
	Transition Transition `json:"transition" binding:"required"`
}

type ChromaKeyRequest struct {
	ProjectID  string  `json:"project_id" binding:"required"`
	ClipID     string  `json:"clip_id" binding:"required"`
	Color      string  `json:"color" binding:"required"`
	Similarity float64 `json:"similarity"`
	Blend      float64 `json:"blend"`
}

type AudioProcessRequest struct {
	ProjectID string  `json:"project_id" binding:"required"`
	ClipID    string  `json:"clip_id" binding:"required"`
	Volume    float64 `json:"volume"`
	FadeIn    float64 `json:"fade_in"`
	FadeOut   float64 `json:"fade_out"`
	Normalize bool    `json:"normalize"`
}

type TextRenderRequest struct {
	ProjectID   string      `json:"project_id" binding:"required"`
	ClipID      string      `json:"clip_id" binding:"required"`
	TextOverlay TextOverlay `json:"text_overlay" binding:"required"`
}

type EqualizerRequest struct {
	ProjectID string   `json:"project_id" binding:"required"`
	ClipID    string   `json:"clip_id" binding:"required"`
	Bands     []EQBand `json:"bands" binding:"required"`
}

type NoiseRemovalRequest struct {
	ProjectID string  `json:"project_id" binding:"required"`
	ClipID    string  `json:"clip_id" binding:"required"`
	Strength  float64 `json:"strength"`
}

type NormalizeRequest struct {
	ProjectID   string  `json:"project_id" binding:"required"`
	ClipID      string  `json:"clip_id" binding:"required"`
	TargetLevel float64 `json:"target_level"`
}

type MaskRequest struct {
	ProjectID string `json:"project_id" binding:"required"`
	ClipID    string `json:"clip_id" binding:"required"`
	Mask      Mask   `json:"mask" binding:"required"`
}

type PipRequest struct {
	ProjectID string      `json:"project_id" binding:"required"`
	ClipID    string      `json:"clip_id" binding:"required"`
	Pip       PipSettings `json:"pip" binding:"required"`
}

type WaveformRequest struct {
	MediaID   string `json:"media_id" binding:"required"`
	ProjectID string `json:"project_id" binding:"required"`
}
