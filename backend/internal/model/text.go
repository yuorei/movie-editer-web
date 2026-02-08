package model

type TextOverlay struct {
	ID         string  `json:"id"`
	Text       string  `json:"text"`
	FontFamily string  `json:"font_family"`
	FontSize   int     `json:"font_size"`
	Color      string  `json:"color"`
	BgColor    string  `json:"bg_color,omitempty"`
	X          float64 `json:"x"`
	Y          float64 `json:"y"`
	StartTime  float64 `json:"start_time"`
	EndTime    float64 `json:"end_time"`
	Bold       bool    `json:"bold"`
	Italic     bool    `json:"italic"`
	Alignment  string  `json:"alignment,omitempty"`
}
