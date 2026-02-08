package model

type EQBand struct {
	Frequency float64 `json:"frequency"`
	Gain      float64 `json:"gain"`
}

type Mask struct {
	Type    string  `json:"type"`
	X       float64 `json:"x"`
	Y       float64 `json:"y"`
	Width   float64 `json:"width"`
	Height  float64 `json:"height"`
	Feather float64 `json:"feather"`
	Invert  bool    `json:"invert"`
}

type PipSettings struct {
	Enabled bool    `json:"enabled"`
	X       float64 `json:"x"`
	Y       float64 `json:"y"`
	Width   float64 `json:"width"`
	Height  float64 `json:"height"`
	Opacity float64 `json:"opacity"`
}

type Clip struct {
	ID             string        `json:"id"`
	MediaID        string        `json:"media_id"`
	TrackID        string        `json:"track_id"`
	Start          float64       `json:"start"`
	End            float64       `json:"end"`
	TrimStart      float64       `json:"trim_start"`
	TrimEnd        float64       `json:"trim_end"`
	Volume         float64       `json:"volume"`
	Speed          float64       `json:"speed"`
	FadeIn         float64       `json:"fade_in"`
	FadeOut        float64       `json:"fade_out"`
	Effects        []Effect      `json:"effects,omitempty"`
	Transitions    []Transition  `json:"transitions,omitempty"`
	TextOverlays   []TextOverlay `json:"text_overlays,omitempty"`
	Keyframes      []Keyframe    `json:"keyframes,omitempty"`
	BlendMode      string        `json:"blend_mode,omitempty"`
	EQBands        []EQBand      `json:"eq_bands,omitempty"`
	NoiseRemoval   float64       `json:"noise_removal,omitempty"`
	NormalizeLevel float64       `json:"normalize_level,omitempty"`
	Mask           *Mask         `json:"mask,omitempty"`
	Pip            *PipSettings  `json:"pip,omitempty"`
}

type Track struct {
	ID    string `json:"id"`
	Name  string `json:"name"`
	Type  string `json:"type,omitempty"`
	Clips []Clip `json:"clips"`
	Muted bool   `json:"muted"`
	Solo  bool   `json:"solo"`
}

type Timeline struct {
	Tracks []Track `json:"tracks"`
}
