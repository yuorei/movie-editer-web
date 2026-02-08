package config

type Config struct {
	Port       string
	StorageDir string
}

func New() *Config {
	return &Config{
		Port:       ":8080",
		StorageDir: "./storage",
	}
}
