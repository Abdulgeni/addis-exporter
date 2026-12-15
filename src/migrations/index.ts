import * as migration_20261214_232432_initial_content_model from './20261214_232432_initial_content_model';
import * as migration_20261215_083037_add_sample_request_fields from './20261215_083037_add_sample_request_fields';
import * as migration_20261215_091848_add_visit_request_fields from './20261215_091848_add_visit_request_fields';
import * as migration_20261215_102432_add_quote_fields from './20261215_102432_add_quote_fields';
import * as migration_20261215_111031_reading_unique_per_device_time from './20261215_111031_reading_unique_per_device_time';
import * as migration_20261215_141710_rate_limits from './20261215_141710_rate_limits';

export const migrations = [
  {
    up: migration_20261214_232432_initial_content_model.up,
    down: migration_20261214_232432_initial_content_model.down,
    name: '20261214_232432_initial_content_model',
  },
  {
    up: migration_20261215_083037_add_sample_request_fields.up,
    down: migration_20261215_083037_add_sample_request_fields.down,
    name: '20261215_083037_add_sample_request_fields',
  },
  {
    up: migration_20261215_091848_add_visit_request_fields.up,
    down: migration_20261215_091848_add_visit_request_fields.down,
    name: '20261215_091848_add_visit_request_fields',
  },
  {
    up: migration_20261215_102432_add_quote_fields.up,
    down: migration_20261215_102432_add_quote_fields.down,
    name: '20261215_102432_add_quote_fields',
  },
  {
    up: migration_20261215_111031_reading_unique_per_device_time.up,
    down: migration_20261215_111031_reading_unique_per_device_time.down,
    name: '20261215_111031_reading_unique_per_device_time',
  },
  {
    up: migration_20261215_141710_rate_limits.up,
    down: migration_20261215_141710_rate_limits.down,
    name: '20261215_141710_rate_limits',
  },
];
