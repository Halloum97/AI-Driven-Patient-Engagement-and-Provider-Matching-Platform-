<?php
/*
Plugin Name: SVT Chat Widget
Description: Embeds the SVT chat widget and exposes settings for API + consent.
Version: 0.1.7
*/

if ( ! defined( 'ABSPATH' ) ) {
    exit;
}

/*
 * -------- 1. Defaults --------
 */
function svt_chat_default_options() {
    return array(
        'svt_chat_api_url'         => '',
        'svt_chat_require_consent' => 0,
        'svt_chat_consent_text'    => 'By using this chat you agree we may store brief conversation snippets for quality.',
        'svt_chat_privacy_url'     => '',
    );
}

/*
 * -------- 2. Activation: seed sane defaults --------
 */
function svt_chat_activate() {
    foreach ( svt_chat_default_options() as $key => $val ) {
        // null means “does not exist” – we don’t want to overwrite real user values
        if ( get_option( $key, null ) === null ) {
            add_option( $key, $val );
        }
    }
}
register_activation_hook( __FILE__, 'svt_chat_activate' );

/*
 * -------- 3. Shared sanitizers --------
 */

/**
 * Enforce https:// or return previous stored value + add admin error.
 */
function svt_chat_sanitize_https_url( $val, $option_name ) {
    $val = trim( (string) $val );

    // allow empty
    if ( $val === '' ) {
        return '';
    }

    $url = esc_url_raw( $val );

    if ( $url && stripos( $url, 'https://' ) === 0 ) {
        // prevent double-slash when widget appends /chat
        return rtrim( $url, '/' );
    }

    // bad value – preserve previous
    $old = get_option( $option_name, '' );

    add_settings_error(
        'svt_chat',
        $option_name,
        __( 'URL must start with https://', 'svt-chat' ),
        'error'
    );

    return $old;
}

/**
 * Checkbox → 0/1
 */
function svt_chat_sanitize_checkbox( $val ) {
    return ( ! empty( $val ) ) ? 1 : 0;
}

/**
 * Consent text – trim, allow safe HTML, limit to 500, and if consent is ON, require something.
 */
function svt_chat_sanitize_consent_text( $val ) {
    $val = trim( (string) $val );

    // hard cap at 500
    if ( strlen( $val ) > 500 ) {
        $val = substr( $val, 0, 500 );
        add_settings_error(
            'svt_chat',
            'svt_chat_consent_text',
            __( 'Consent text was longer than 500 characters and was truncated.', 'svt-chat' ),
            'error'
        );
    }

    // if the user checked the box in this form submit, we want some text
    $require = ! empty( $_POST['svt_chat_require_consent'] ); // phpcs:ignore WordPress.Security.NonceVerification.Missing
    if ( $require && $val === '' ) {
        // keep old
        $old = get_option( 'svt_chat_consent_text', '' );
        add_settings_error(
            'svt_chat',
            'svt_chat_consent_text',
            __( 'Consent is required but consent text is empty.', 'svt-chat' ),
            'error'
        );
        return $old;
    }

    return wp_kses_post( $val );
}

/*
 * -------- 4. Register settings (admin_init) --------
 */
function svt_chat_register_settings() {

    $group = 'svt_chat';

    // API URL
    register_setting(
        $group,
        'svt_chat_api_url',
        array(
            'type'              => 'string',
            'sanitize_callback' => function ( $val ) {
                return svt_chat_sanitize_https_url( $val, 'svt_chat_api_url' );
            },
            'default'           => '',
        )
    );

    // require consent
    register_setting(
        $group,
        'svt_chat_require_consent',
        array(
            'type'              => 'boolean',
            'sanitize_callback' => 'svt_chat_sanitize_checkbox',
            'default'           => 0,
        )
    );

    // consent text
    register_setting(
        $group,
        'svt_chat_consent_text',
        array(
            'type'              => 'string',
            'sanitize_callback' => 'svt_chat_sanitize_consent_text',
            'default'           => svt_chat_default_options()['svt_chat_consent_text'],
        )
    );

    // privacy URL – https or empty
    register_setting(
        $group,
        'svt_chat_privacy_url',
        array(
            'type'              => 'string',
            'sanitize_callback' => function ( $val ) {
                // allow empty, otherwise https://
                if ( trim( $val ) === '' ) {
                    return '';
                }
                return svt_chat_sanitize_https_url( $val, 'svt_chat_privacy_url' );
            },
            'default'           => '',
        )
    );
}
add_action( 'admin_init', 'svt_chat_register_settings' );

/*
 * -------- 5. Add Settings - SVT Chat --------
 */
function svt_chat_add_settings_page() {
    add_options_page(
        __( 'SVT Chat', 'svt-chat' ),
        __( 'SVT Chat', 'svt-chat' ),
        'manage_options',
        'svt-chat',
        'svt_chat_render_settings_page'
    );
}
add_action( 'admin_menu', 'svt_chat_add_settings_page' );

/*
 * -------- 6. Render admin page --------
 */
function svt_chat_render_settings_page() {
    if ( ! current_user_can( 'manage_options' ) ) {
        return;
    }
    ?>
    <div class="wrap">
        <h1><?php esc_html_e( 'SVT Chat Settings', 'svt-chat' ); ?></h1>
        <p><?php esc_html_e( 'Set the chat API endpoint and consent options used by the front-end widget.', 'svt-chat' ); ?></p>

        <?php settings_errors( 'svt_chat' ); ?>

        <form action="options.php" method="post">
            <?php settings_fields( 'svt_chat' ); ?>

            <table class="form-table" role="presentation">
                <tbody>
                <tr>
                    <th scope="row">
                        <label for="svt_chat_api_url">API Base URL (https)</label>
                    </th>
                    <td>
                        <input type="url"
                               class="regular-text code"
                               id="svt_chat_api_url"
                               name="svt_chat_api_url"
                               value="<?php echo esc_attr( get_option( 'svt_chat_api_url', '' ) ); ?>"
                               placeholder="https://your-tunnel.example.com" />
                        <p class="description">Base URL only; the widget calls “/chat”, “/triage”, etc.</p>
                    </td>
                </tr>

                <tr>
                    <th scope="row"><?php esc_html_e( 'Require consent', 'svt-chat' ); ?></th>
                    <td>
                        <label for="svt_chat_require_consent">
                            <input type="checkbox"
                                   id="svt_chat_require_consent"
                                   name="svt_chat_require_consent"
                                   value="1"
                                   <?php checked( (int) get_option( 'svt_chat_require_consent', 0 ), 1 ); ?> />
                            <?php esc_html_e( 'User must accept before chat runs.', 'svt-chat' ); ?>
                        </label>
                    </td>
                </tr>

                <tr>
                    <th scope="row">
                        <label for="svt_chat_consent_text"><?php esc_html_e( 'Consent text', 'svt-chat' ); ?></label>
                    </th>
                    <td>
                        <textarea id="svt_chat_consent_text"
                                  name="svt_chat_consent_text"
                                  rows="3"
                                  class="large-text"
                                  maxlength="500"><?php echo esc_textarea( get_option( 'svt_chat_consent_text', '' ) ); ?></textarea>
                        <p class="description">
                            <?php esc_html_e( 'Shown when consent is required. Max 500 characters.', 'svt-chat' ); ?>
                        </p>
                    </td>
                </tr>

                <tr>
                    <th scope="row">
                        <label for="svt_chat_privacy_url"><?php esc_html_e( 'Privacy URL', 'svt-chat' ); ?></label>
                    </th>
                    <td>
                        <input type="url"
                               class="regular-text"
                               id="svt_chat_privacy_url"
                               name="svt_chat_privacy_url"
                               value="<?php echo esc_attr( get_option( 'svt_chat_privacy_url', '' ) ); ?>"
                               placeholder="https://therapyinmotion.example.com/privacy" />
                        <p class="description">
                            <?php esc_html_e( 'Optional link to privacy / terms. Must be HTTPS if set.', 'svt-chat' ); ?>
                        </p>
                    </td>
                </tr>
                </tbody>
            </table>

            <?php submit_button(); ?>
        </form>
    </div>
    <?php
}

/*
 * -------- 7. Front-end enqueue --------
 */
add_action( 'wp_enqueue_scripts', function () {

    // Only load on the public site.
    if ( is_admin() || is_feed() ) {
        return;
    }

    $base = plugin_dir_url( __FILE__ );
    $path = plugin_dir_path( __FILE__ );

    // File handles + versions
    $js_path  = $path . 'svt-chat.js';
    $css_path = $path . 'svt-chat.css';

    $js_ver  = file_exists( $js_path )  ? filemtime( $js_path )  : '0.1.7';
    $css_ver = file_exists( $css_path ) ? filemtime( $css_path ) : $js_ver;

    // Register the bundle (footer = true)
    wp_register_script( 'svt-chat', $base . 'svt-chat.js', array(), $js_ver, true );

    // 1) Minimal Node-ish globals BEFORE the bundle runs
    wp_add_inline_script(
        'svt-chat',
        '(function(){window.process=window.process||{env:{}};if(!window.process.env){window.process.env={};}window.global=window;})();',
        'before'
    );

    // 2) Runtime flags from WP options (normalized)
    $api             = trim( (string) get_option( 'svt_chat_api_url', '' ) );
    $require_consent = (int) get_option( 'svt_chat_require_consent', 0 );
    $consent_text    = (string) get_option( 'svt_chat_consent_text', '' );
    $privacy_url     = trim( (string) get_option( 'svt_chat_privacy_url', '' ) );

    // Build a compact config object. Only include non-empty strings.
    $cfg = array(
        'REQUIRE_CONSENT' => (bool) $require_consent,
    );
    if ( $api !== '' )         { $cfg['API_BASE']     = $api; }
    if ( $consent_text !== '' ){ $cfg['CONSENT_TEXT'] = $consent_text; }
    if ( $privacy_url !== '' ) { $cfg['PRIVACY_URL']  = $privacy_url; }

    // Back-compat flags (optional): if API missing, set markers JS might read.
    if ( $api === '' ) {
        $cfg['MISSING_API'] = true;
    }

    // Emit a single namespaced object + (optional) legacy globals for current JS.
    $inline  = 'window.SVT_CHAT=' . wp_json_encode( $cfg ) . ';';
    $inline .= 'window.SVT_CHAT_REQUIRE_CONSENT=' . ( $require_consent ? 'true' : 'false' ) . ';';
    $inline .= 'window.SVT_CHAT_CONSENT_TEXT=' . ( $consent_text === '' ? '""' : wp_json_encode( $consent_text ) ) . ';';
    $inline .= 'window.SVT_CHAT_PRIVACY_URL=' . ( $privacy_url === '' ? '""' : wp_json_encode( $privacy_url ) ) . ';';
    if ( $api !== '' ) {
        $inline .= 'window.SVT_CHAT_API_BASE=' . wp_json_encode( $api ) . ';';
    } else {
        $inline .= 'window.SVT_CHAT_API_BASE=null;window.SVT_CHAT_MISSING_API=true;';
    }

    wp_add_inline_script( 'svt-chat', $inline, 'before' );

    // 3) Optional CSS with its own mtime
    if ( file_exists( $css_path ) ) {
        wp_enqueue_style( 'svt-chat', $base . 'svt-chat.css', array(), $css_ver );
    }

    // Finally, enqueue the JS
    wp_enqueue_script( 'svt-chat' );
} );