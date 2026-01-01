<?php
// Only run when WordPress is uninstalling this plugin.
if ( ! defined( 'WP_UNINSTALL_PLUGIN' ) ) {
    exit;
}

global $wpdb;
$prefix = 'svt_chat_';
$known_keys = array(
    'svt_chat_api_url',
    'svt_chat_require_consent',
    'svt_chat_consent_text',
    'svt_chat_privacy_url',
);

function svt_chat_cleanup_site( $prefix, $known_keys ) {
    global $wpdb;

    // Remove known options (idempotent).
    foreach ( $known_keys as $k ) {
        delete_option( $k );
    }

    // Sweep ANY future options with our prefix.
    $like = $wpdb->esc_like( $prefix ) . '%';
    $wpdb->query( $wpdb->prepare(
        "DELETE FROM {$wpdb->options} WHERE option_name LIKE %s",
        $like
    ) );

    // If we ever used transients with our prefix, remove them too (no-op if none exist).
    $like_t  = $wpdb->esc_like( '_transient_' . $prefix ) . '%';
    $like_to = $wpdb->esc_like( '_transient_timeout_' . $prefix ) . '%';
    $wpdb->query( $wpdb->prepare(
        "DELETE FROM {$wpdb->options} WHERE option_name LIKE %s OR option_name LIKE %s",
        $like_t, $like_to
    ) );
}

if ( is_multisite() ) {
    // Clean every site in the network.
    foreach ( get_sites( array( 'fields' => 'ids', 'number' => 0 ) ) as $site_id ) {
        switch_to_blog( (int) $site_id );
        svt_chat_cleanup_site( $prefix, $known_keys );
        restore_current_blog();
    }
} else {
    // Single-site cleanup.
    svt_chat_cleanup_site( $prefix, $known_keys );
}
