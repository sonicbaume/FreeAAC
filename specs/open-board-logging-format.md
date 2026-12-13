# .obl Open Board Logging File Format

## Introduction

AAC users provide a unique source of information, in that it’s possible to programmatically track their speech patterns and communication. There are privacy and security implications in this, and any tracking should only be done with the explicit permission of the communicator, but by collecting this information we can gain insights into an AAC user’s language development that can help not only monitor their progression, but reveal strategies for better future support.

However, many systems implement their own logging formats, many of which are not robust or flexible, which prevents researchers from easily collecting information across systems for more generalized insights and trends.

The .obl (stands for Open Board Logging) is a sister format for .obf/.obz, and is meant to address this problem by providing a simple, flexible format for recording and sharing AAC user access logs.

## Basics

.obl (and .obla, see [Anonymization](#anonymization)) files are JSON files that contain a basic structure allowing for one or more log sessions to be stored in a single file. At a basic level, each session includes a list of events, where events could be button presses, navigation, hardware control actions, etc. The format attribute for an .obl file should be “open-board-log-0.1” to support versioning. All IDs in .obl files should be set as strings (not numbers), and IDs should be unique within the .obl file (universally unique IDs are recommended where possible).

Please note that the file itself will not validate as JSON unless the comment text at the beginning of the file is removed. This comment or something similar (with no curly braces within) is not required, but is strongly encouraged. In the case where someone is manually reading the document it serves as a visual warning of the implications of using the data, and should be located at the top of the file. Comments other than this preface (the file beginning with with "/\*" and the comment ending with "\*/") are not supported. Parsing can be easily handled by searching for the first opening curly brace and continuing from there.

/\* NOTICE: The following information represents an individual's communication and should be treated respectfully and securely. \*/  
{  
 "format": "open-board-log-0.1",  
 "user_id": "121515224",  
 "user_name": "Fred Jones",  
 "source": "my_app_name",  
 "locale": "en",  
 "sessions": \[  
 {  
 "id": "1a",  
 "type": "log",  
 "started": "2018-04-19T10:43:01Z",  
 "ended": "2018-04-19T10:57:14Z",  
 "device_id": "iPad 1",  
 "events": \[  
 {  
 "id": "1",  
 "timestamp": "2018-04-19T10:48:01Z",  
 "type": "button",  
 "label": "how are you",  
 "spoken": true  
 }  
 \]  
 },  
 {  
 "id": "1b",  
 "type": "log",  
 "started": "2017-11-11T14:21:01Z",  
 "ended": "2017-11-11T16:35:44Z",  
 "events": \[  
 "id": "1",  
 "timestamp": "2017-11-11T16:28:49.06Z",  
 "type": "action",  
 "action": ":home"  
 \]  
 }  
 \]  
}

The user_id attribute is a required system-generated identifier and can be used by the application to support re-import, but could also be a completely anonymized or even random identifier. source is an optional attribute which you can use to specify the app the data is coming from. user_name is NOT required, and is an identifier for the user, either their actual name, or possibly a login or email address. locale is the default locale for the series of events, but this value can be overridden by individual sessions or events as the user may be switching between multiple locales while communicating.

## Additional Parameters

### Session Objects

.obl files contain one or more session objects. Bundling multiple session objects into a single file makes importing and exporting of multiple sessions easier for developers, and helps keep the files clean and shareable.

{  
 "id": "1a",  
 "type": "log",  
 "started": "2018-04-19T10:43:01Z",  
 "ended": "2018-04-19T10:57:14Z",  
 "device_id": "iPad 1",  
 "events": \[  
 {  
 "id": "111",  
 "timestamp": "2016-06-21T15:21:55.08Z",  
 "type": "action",  
 "action": ":home"  
 }  
 \]  
}

Each session contains some basic required information including a unique id, type, and started and ended times for the session (iso8601 UTC date-and-time formatted string). The type attribute denotes the type of session. Currently “log” is the only supported session type, and the parser can ignore any unrecognized or unsupported session types (see [Extensions](#extensions)). Developers may think that started and ended can be inferred from the list of events, but this is not necessarily true, since the session can start long before any buttons are pressed.

Optional information includes locale, and device_id to differentiate multiple devices for the same user.

### Event Objects

A session object of type “log” must contain a list of events. Each event object has some required attributes include a unique id, timestamp (iso 8601 UTC date-and-time formatted string) and type. Supported types include “button”, “action”, and “utterance”. Additional types can be ignored by the parser (see [Extensions](#extensions)). The timestamp should be recorded as accurately as possible, and event objects should be sorted in order, with the earliest timestamp coming first. All timestamps should occur between or matching the session’s started and ended attributes.

{  
 "id": "a14",  
 "timestamp": "2017-01-01T08:05:02.19Z",  
 "geo": \[33.1261263,-117.3136773, 200\],  
 "location_id": "1125f",  
 "orientation": {  
 "alpha": 52.92033887557324,  
 "beta": \-0.3859805683160319,  
 "gamma": 61.9248801392893,  
 "layout": "landscape-primary"  
 },  
 "system": "iOS",  
 "volume": 0.5,  
 "screen_brightness": 1.0,  
 "ambient_light": 2200,  
 "window_width": 0,  
 "window_height": 0,  
 "ip_address_id": "addr1",  
 "type": "button",  
 "label": "eat",  
 "button_id": "1_123",  
 "board_id": "a24t2t8",  
 "percent_x": 0.823523875623,  
 "percent_y": 0.523525253252,  
 "spoken": true  
}

Event objects can contain many optional attributes. Supported optional attributes include locale, ip_address_id (user-specific identifier used to differentiate multiple IP addresses), geo (an array of latitude, longitude and optionally altitude in meters), location_id (an identifier representing a cluster of similar geolocations), system (hardware brand), window_width (in pixels), window_height (in pixels), orientation (a dictionary of orientation values), volume (as a percent, 0.0 \- 1.0), ambient_light (measured in lumens), screen_brightness (as a percent, 0.0 \- 1.0), percent_x (x location of the selection event as a percent of the full window width), percent_y (y location of the selection event as a percent of the full window height), etc. (for unlisted attributes, consider using [Extensions](#extensions)). Additionally, the modeling attribute can be defined, which directs whether the event was performed by the user (modeling=false) or by someone else for instruction or support (modeling=true). If missing, modeling is assumed to be false.

If using location_id to cluster into geographic locations, it is very likely that some events or sessions will fall outside the boundaries of any cluster. In this case, please omit location_id rather than generating numerous tiny location clusters.

#### Button Events

Events of type button represent a button activation by the user. This could happen as a physical button press by touching the screen, a selection by hitting a switch or enter key, an activation by dwell or eye gaze control, etc. Specialized app-generated buttons like “clear” or “home” should be considered action events instead of button events. button events will include some additional attributes, including label, and spoken (boolean).

Optional attributes for button events include button_id, board_id, vocalization (when what is spoken is different than the button label), and image_url (if available).

{  
 "id": "55xf76",  
 "timestamp": "2018-03-27T22:22:22.22Z",  
 "type": "button",  
 "label": "hungry",  
 "button_id": "1241",  
 "board_id": "222ha"  
 "spoken": true,  
 "vocalization": "I am hungry",  
 "image_url": "http\://pictures.com/hungry.png",  
 "modeling": false  
}

Some buttons have specialized functions. For example, keyboard buttons often add to the spelling of a word instead of speaking the letter, and inflection buttons modify the last word to make it past-tense, plural, etc. These specialized behaviors are called actions, and many can be triggered either by a user-generated button or by the system itself. When they are triggered by a system action they are action events, but when they are triggered by a user-generated button they should be recorded as button events with an actions attribute defined. This actions attribute matches the characteristics of action events, minus the id, type and timestamp attributes.

{  
 "id": "a1",  
 "timestamp": "2018-04-19T10:44:05.12Z",  
 "type": "button",  
 "label": "erase-and-go",  
 "button_id": "1241",  
 "board_id": "222ha"  
 "spoken": false,  
 "actions": \[  
 {  
 "action": ":clear"  
 },  
 {  
 "action": ":open_board",  
 "destination_board_id": "76543"  
 }  
 \]  
}

Some AAC systems have mechanisms to auto-jump to a home board or other starting point when a non-linked button is hit. This is different than the :open_board action because it is not a deliberate navigation by the user, and is considered an action of special type :auto_home and should be recorded in the button actions list.

{  
 "id": "a1",  
 "timestamp": "2018-04-19T10:44:05.12Z",  
 "type": "button",  
 "label": "frustrated",  
 "button_id": "1241",  
 "board_id": "222ha"  
 "spoken": true,  
 "actions": \[  
 {  
 "action": ":auto_home",  
 "destination_board_id": "76543"  
 }  
 \]  
}

#### Utterance Events

Events of type utterance represent a user triggering speech output of a sentence or collection of buttons (for example, hitting the sentence box at the top of many AAC apps). utterance events will include a text attribute which specifies the complete sentence or combination that was spoken together. Optionally these events can include a buttons attribute which define limited attributes of the buttons and actions that were used to create the utterance.

{  
 "id": "u14",  
 "timestamp": "2018-04-11T16:31:04.12Z",  
 "type": "utterance",  
 "text": "I want to tell you all about it",  
 "buttons": \[  
 {"id": "1", "label": "I want", "board_id": "123"},  
 {"id": "2", "label": "to", "board_id": "123"},  
 {"id": "5", "label": "tell", "board_id": "123"},  
 {"id": "6", "label": "y", "board_id": "123", "action": "+y"},  
 {"id": "7", "label": "o", "board_id": "123", "action": "+o"},  
 {"action": ":completion", "text": "you"},  
 {"id": "w4", "label": "all", "board_id": "987"},  
 {"id": "w5", "label": "about", "board_id": "987"},  
 {"id", "9", "label": "something", "vocalization": "it", "board_id": "444c"},  
 \]  
}

#### Action Events

Events of type action represent specialized actions that are not stored on user-generated buttons but are triggered by the user (changing the volume, selecting a word prediction option, navigating to another board, clearing the sentence, triggering an alert sound, etc.). action events will include some additional attributes, especially the action attribute which defines the type of action. The list of suggested supported actions are:

- \+something \- append letter(s) to a currently-spelled word or number
- :space \- finish spelling and start a new word
- :home \- return to the user’s home board
- :speak \- speak the current sentence box contents
- :clear \- clear the sentence box
- :backspace \- remove the last entry in the sentence box
- :completion \- select an autocomplete spelling of a partially-spelled word
- :prediction \- select an auto-suggested next word
- :modification \- applying a grammatical modification to the previous word such as making it past tense, plural, etc.
- :open_board \- jump to a new board or view

All action values start with either a ":" or a "\+". "\+"-prefixed actions are spelling actions, where the action defines what is added as a keyboard press ("\+a", "\+s", "\+k", would spell "ask")

{  
 "id": "4",  
 "timestamp": "2018-04-19T10:46:08.47Z",  
 "type": "action",  
 "action": ":home"  
},  
{  
 "id": "6",  
 "timestamp": "2018-04-19T10:46:11.33Z",  
 "type": "action",  
 "action": "+w"  
}

Any actions that jump the user to a new board or view should include the destination_board_id attribute.

{  
 "id": "1",  
 "timestamp": "2018-04-19T10:44:05.12Z",  
 "type": "action",  
 "action": ":open_board",  
 "destination_board_id": "12345",  
},  
{  
 "id": "2",  
 "timestamp": "2018-04-19T10:45:55.72Z",  
 "type": "action",  
 "action": ":back",  
 "destination_board_id": "destination_id(optional)"  
}

Word-completion actions (think of a mobile keyboard, where you start typing "b", "a", then hit the autocomplete "banana" to finish the word without spelling the rest) are of type :completion and should include a text attribute with the final word completion. Word prediction actions (think you hit "I" and then "feel" and the system suggests "pretty" as a good next word, so you go with it) are of type :prediction and should include a text attribute as well.

{  
 "id": "5",  
 "timestamp": "2018-04-19T10:46:09.75Z",  
 "type": "action",  
 "action": ":completion",  
 "text": "happiness"  
},  
{  
 "id": "5",  
 "timestamp": "2018-04-19T10:46:11.34Z",  
 "type": "action",  
 "action": ":prediction",  
 "text": "never"  
}

Grammatical modifications to a word (making the last word past tense, plural, superlative, etc.) are actions of type :modification and should include a text attribute with the resulting final word. They may also include a modification_type attribute representing the transformation (plural, singular, comparative, superlative, possessive, past, present-participle, etc.).

{  
 "type": "button",  
 "label": "happy"  
},  
{  
 "id": "5",  
 "timestamp": "2018-04-19T10:46:09.75Z",  
 "type": "action",  
 "action": ":modification",  
 "text": "happier",  
 "modification_type": "comparative"  
}

Sometimes actions can be triggered by button activations, such as when hitting a user-generated button clears the sentence or navigates to another board. In these cases the event should be recorded as a button event, with a special actions attribute which includes a list of all the action event triggered by the button selection.

{  
 "id": "a1",  
 "timestamp": "2018-04-19T10:44:05.12Z",  
 "type": "button",  
 "label": "beep-and-home",  
 "button_id": "1241",  
 "board_id": "222ha"  
 "spoken": false,  
 "actions": \[  
 {  
 "action": ":beep"  
 },  
 {  
 "action": ":home"  
 }  
 \]  
}

#### Note Events

Some systems support recording achievements, goals or other markers that may make sense to include in a collection of logs. These can be recorded as note events and require the additional text attribute. Optional attributes include author_name, author_email, author_url. Manually-recorded notes will most likely appear in their own session object, since they typically are recorded outside the communicator's flow.

{  
 "id": "u14",  
 "timestamp": "2018-04-11T16:31:04.12Z",  
 "type": "note",  
 "text": "Today we started working with a new therapist. She has some different approaches for us to try. We're very excited\!",  
 "author_name": "mom",  
 "author_url": "http\://my.app/mom"  
}

#### Other Events

Other event types can be added, but may be ignored by different parsers. When defining new event types and their additional attributes, please consider using [Extensions](#extensions) to prevent collisions with other implementations.

{  
 "id": "extra1",  
 "timestamp": "2016-07-20T05:00:00.11Z",  
 "type": "ext_myapp_music_control",  
 "action": "pause"  
}

### Extensions

If there are additional parameters you need that aren’t available, you are free to add them to the file at any level, just make sure to prefix them with ext\_ to prevent any collisions on the future. It is recommended that you include the name of your app in the attribute name (i.e. for an app called “speakify” you could define ext_speakify_event_color, ext_speakify_session_background_music, etc.)

### Anonymization

Because of the personal nature of the data being recorded and shared, many users will be cautious about sharing their information with others. This is understandable but can make it hard for researchers to collect enough data sources to be confident in their research. As such, .obl supports anonymization protocols as an added level of security and to help users feel more comfortable sharing their information. Individual sessions can be anonymized, and any session object that have been anonymized should include an anonymizations attribute specifying a list of the types of anonymizations that have been applied. This can help researchers know how confident to be in their data conclusions based on transformations that have been applied to the user's data. The following types of anonymizations are supported:

- **id_pseudonymization** \- all IDs are mapped to values that are randomly-generated, simple index values, or are properly [pseudonymized](https://en.wikipedia.org/wiki/Pseudonymization). Note that hashing is NOT the same as pseudonymization, since if a person knows the hashing algorithm and the output, they can work backwards to discover the original identifier. If multiple sessions are included in a single file, they can share the same mapping.
- **timestamp_shift** \- all timestamps in the file have been shifted linearly so as to have the started attribute of the first session fall on 2000-01-01T00:00:00.00Z. All time entries in the file must have the same unit of time subtracted from their value as was subtracted from the earliest timestamp to make it match the specified timestamp.
- **timestamp_jitter** \- for all sessions, each event timestamp must be shifted forward or backward in time by a random amount within the range one half of the distance between it and the preceding event and one half of the distance between it and the following event, with each timestamp shifted using a new random number and the unique distances between itself and neighboring events.
- **geolocation_masking** \- all geolocation attributes have been removed and geolocations defined in the log have been clustered to represent specific locations using the location_id attribute. Each location has been mapped to a unique [pseudonymized](https://en.wikipedia.org/wiki/Pseudonymization), indexed or randomly-generated identifier. If multiple sessions are included in a single file, the same mapping may be applied across all sessions.
- **net_masking** \- all IP addresses, SSIDs or other network identifiers have been removed or mapped to unique [pseudonymized](https://en.wikipedia.org/wiki/Pseudonymization), indexed or randomly-generated identifiers. If multiple sessions are included in a single file, the same mapping may be applied across all sessions.
- **fringe_masking** \- all spelling buttons and spelling actions have been removed, and user-selected words (label, vocalization, completion) that are not included in the app's core vocabulary list (at the very least any personalized buttons) have been mapped to unique [pseudonymized](https://en.wikipedia.org/wiki/Pseudonymization), indexed or randomly-generated identifiers. Utterance events that cannot be guaranteed to contain only core or pre-programmed words must have their buttons attribute removed and the text attribute mapped to unique [pseudonymized](https://en.wikipedia.org/wiki/Pseudonymization), indexed or randomly-generated identifiers or redacted ("I live at ????" or something similar). Alternatively the text and buttons attributes can be removed instead of protected. Any object that is modified should have a redacted attribute set to true. If multiple sessions are included in a single file, they can share the same mapping.
- **name_masking** \- all names (user_name, author_name) have been removed or mapped to unique [pseudonymized](https://en.wikipedia.org/wiki/Pseudonymization), indexed or randomly-generated identifiers.
- **url_stripping** \- all attributes with URL or email address values have been removed.
- **extras_removed** \- any extensions or undefined attributes have been removed, or their inclusion has been approved by an independent third party as sufficiently anonymized in that no user-identifiable data is included, and any attributes which could be used to identify a specific user based on pattern extraction, location extrapolation, hardware identification, time inference or other personalizations have been de-identified using the same strategies listed above (masking, shifting, adding jitter, stripping).

One or more of these anonymizations can be applied to a session. If implementing tools are going to support anonymization then they MUST follow the guidelines for each implemented anonymization type exactly as described, paying special attention to any requirements for randomization and masking. Any masked IDs must be unique to the current user. For example geo_masking must not allow someone to determine from Jason and Freida's geo_masked log files that they live at the same house or go to the same school based on the fact the both share a location_id. If the IDs are numerically indexed (location1, location2, etc.) then this is not an issue, but if they are pseudonymized then care needs to be taken to ensure uniqueness across users. Another example would be with id_pseudonymization if two users were using the same boards, the IDs can be the same across multiple file generations for the same user, but it should not be possible for someone with files from two users to discover that they use the same boards based on board_id.

If no offending data is included then the session is said to support the anonymization type (for example if no IP addresses are recorded, you can add 'ip_masking' as a supported anonymization).

If all sessions in an .obl file have ALL of these anonymizations applied EXACTLY AND COMPLETELY then the root object may include an anonymized attribute set to true, and the file can choose instead to use the .obla file extension (Open Board Logging \- Anonymized) . **The anonymized attribute should not be set to true unless all anonymizations are correctly applied.** Marking an .obla file as anonymized represents an assurance to the user that their information is respected and protected, and should be considered a material commitment by the implementing system.

{  
 "format": "open-board-log-0.1",  
 "user_id": "3oc98no5m5287a58a25",  
 "anonymized": true,  
 "source": "my_app_name",  
 "locale": "en",  
 "sessions": \[  
 {  
 "id": "1a",  
 "type": "log",  
 "anonymizations": \["id_pseudonymization", "timestamp_shift", "timestamp_jitter", "geolocation_masking", "net_masking", "fringe_masking", "name_masking", "url_stripping", "extras_removed"\],  
 "started": "2016-07-24T10:43:01Z",  
 "ended": "2016-07-24T10:57:14Z",  
 "device_id": "asa438taot",  
 "events": \[  
 {  
 "id": "1",  
 "timestamp": "2016-07-24T10:48:01Z",  
 "type": "button",  
 "label": "hello",  
 "spoken": true  
 }  
 {  
 "id": "2",  
 "timestamp": "2016-07-24T10:48:09Z",  
 "type": "button",  
 "label": ":4ta8o2t8y4o",  
 "redacted": true,  
 "spoken": true  
 }  
 \]  
 }  
 \]  
}

Current Claimed .obla protections:

- Through geolocation_masking it should not be possible to tie an .obla file to a user based on their home address, place of work, etc. using lat/long coordinates.
- Through timestamp_jitter it should be more difficult to tie an .obla file to a user based on their cadence or button-hitting speed.
- Through timestamp_shift it should not be possible to tie an .obla file to a user based on their time zone and daily communication schedule.
- Through timestamp_shift it should not be be possible to locate someone in the real world based on their use of core words in an .obla file to describe a one-time event ("I get to go to the play with my mom on Friday").
- Through fringe_masking it should not be possible to tie an .obla file to a user based on personal information like name, address, place of work, which may be stored on buttons or spelled out by the user via keyboard.
- Through net_masking it should not be possible to tie an .obla file to a user based on their network address or wifi connections.
- Through id_pseudonymization and name_masking it should not be possible to tie an .obla file to a user even with access to their account information in their communication system which would give access to original user names, board ids, etc.

Current Known .obla vulnerabilities:

- If someone has access to a user's board contents and that user's boards are unique or heavily modified from a template, it may be possible to tie an .obla file to that user by partially recreating their boards based on the mapping of buttons pressed to board_id values on button events. This risk is only partially mitigated by fringe_masking.
- If someone has access to a user's usage patterns it may be possible to tie an .obla file to that user based on their speed of communication, matched with the frequency of word usage. This risk is strongly but not completely mitigated by fringe_masking and timestamp_jitter.
- If someone has access to or is familiar with a user's usage patterns it may be possible to tie an .obla file to that user based on their habitual combination of core words (for example, someone who always follows "want" with "now" then "please" then "thank you" could potentially be identified be someone who knew them). It is not clear how to mitigate this risk.
- If a user is using a popular board set, it is likely not difficult to tie an .obla file to the board set by partially recreating their boards based on the mapping of buttons pressed to board_id values on button events. We have not attempted to mitigate this risk.
- If someone has access to a non-anonymized .obl file covering one or more of the same sessions as in an .obla file it is very likely they can tie the .obla file to the original user based on the sequence of words, utterances and modeling events. We have not attempted to mitigate this risk.
- If someone has access to a non-anonymized .obl file covering one or more of the same sessions as in an .obla file it is likely they can tie the .obla file to the original user based on the hardware metrics like volume level, orientation and screen_brightness. We have not attempted to mitigate this risk.
- If someone can externally narrow down the geographic region of a user tied to an .obla file (say, by source IP address from an .obla file upload) it may be possible to physically locate the user based on their use of core words to describe recurring events (eg. "I go to the big red restaurant with a play place every Thursday in the afternoon"). This concern increases with a communicator's language development, but we consider it outside the scope of the current spec.
- If someone can externally determine the location someone is going to be (say, by geolocating based on IP address from an .obla file upload to find the closest special needs school) it may be possible to physically identify the user based on their use of core words to describe themselves (eg. "I have red hair and a big nose"). We consider this outside the scope of the current spec.
- With a small enough pool of .obla files, if the users of the .obla files are known, it may be possible to tie .obla files to individual users with basic information like their age and disability, which can imply access method or speed of access.

Based on our current assessment, the risk of users being discovered via .obla exposure is relatively small. Attack vectors require pre-existing information about the user (which will be rare, and is unlikely to help in a large enough pool of logs), or collusion with the party collecting the .obla files (which can be mitigated via trusted sources). We feel that having an option like .obla where users can comfortably share their usage information potentially in a public manner as part of a pool of diverse logs, can help move the AAC industry forward with new discoveries based on larger data sources than have been available in the past.

### **Licensing**

In some cases users may want to release their logs under a specific license, so as to allow its general use without having to request explicit permission each time the log is shared. If no license is defined for a resource then the importing app should assume it is private, all rights reserved.

{  
 "format": "open-board-log-0.1",  
 "id": "1",  
 "user_name": "Fred Miller",  
 "license": {  
 "type": "CC-By",  
 "copyright_notice_url": "https\://creativecommons.org/licenses/by/4.0/",  
 "source_url": "http\://aac.app",  
 "author_name": "Fred Miller",  
 "author_url": "http\://aac.app/user_name",  
 "author_email": "email_or\_link@dontneedboth.com"  
 }  
}

## Parsing Guidelines and Gotchas

All .obl files must validate as JSON (once the header comment is removed), which means you won’t be able to include any comments in the files themselves unless you define them as attributes within the JSON structure. .obl files containing multiple logs can get relatively big, so make sure you can handle parsing large enough files.

Remember, events of the type button may optionally have action events included inside them. This can be confusing at first, but is a necessary compromise since user-generated buttons can optionally trigger multiple action events.

## Changes

3/4/2019 \- Added Changes section

## Future Work

Detail out the specification for the buttons attribute of utterance events.

Need to do more research of possible de-anonymization strategies, and make sure that the anonymization protocols applied are sufficient to remove the possibility of identifying individual users based on their anonymized logs.

We plan to add parsing and validation support to the obf gem library.

Certification process, specifically for anonymization support.

There are additional session types we have considered adding (such as assessments and notes), and there are probably additional event types which will be of general value.

Privacy concerns \- limited tracking or flagged sessions to mark confidential information.

Privacy solutions \- consider E2EE for certain fields or pieces of data. For example, if only "safe" (pre-programmed or known to not include private info) words were recorded, would that be sufficiently private? What if word counts were passed along as raw counts that couldn't be tied back to the rest of the data in the event log? Any time we compartmentalize the data we lose open-ended analysis, but if we find a way to service high-value inquiries then maybe that's sufficient.

Proposed externally, big privacy concerns \- Contextual information (identified individuals, time of day, location, speech recognition from communication partners), around what parties are involved in the conversation (to allow for training language models which can be context-specific/code-switch), or tagging of sessions to allow the user to train multiple models.

## Additional References

- [https\://aacinstitute.org/language-sample-collection-in-aac/](https://aacinstitute.org/language-sample-collection-in-aac/)
- [https\://aacinstitute.org/wp-content/uploads/2015/04/150521-Rights-and-Privacy-Handout.pdf](https://aacinstitute.org/wp-content/uploads/2015/04/150521-Rights-and-Privacy-Handout.pdf)
- [https\://drive.google.com/file/d/1DR0zwtxcGdGiFjn-IoxszkTIzGulCHLS/view?usp=sharing](https://drive.google.com/file/d/1DR0zwtxcGdGiFjn-IoxszkTIzGulCHLS/view?usp=sharing)
- [https\://drive.google.com/file/d/1Vz1F8z5OJsMBaHI0WAm2jliOtcIQU_5i/view?usp=sharing](https://drive.google.com/file/d/1Vz1F8z5OJsMBaHI0WAm2jliOtcIQU_5i/view?usp=sharing)
-

[![88x31.png][image1]](http://creativecommons.org/licenses/by/4.0/)OpenAAC 2020

[image1]: data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAFgAAAAfCAYAAABjyArgAAAFlElEQVR4Xu2azU5bRxTHva4UxJ4Ny7CjrdJlipQ+AH2AVLxBUXeRqIIiUilSJYSoonbRUKm7JsF8fxpswHzaxjaBbHkEHuF0fnM51+O5NmBjX5yEI/2l6/k4M/rfM/85M9cJEelKJBJyj9bDWAKzPxbXFmQ5tSSrmyuS2lqXzZ1N2drNyM7Bjuwd7cpBfl8OC4eSOz6SfDEn+VI+gHnOFY/kyNTRhrZZ04e+aeMDX6ubq9Y3Y8yvzMns8ozMLCZleuG9vJ9/Z/Fu7q28nf3vs4FDdIXctfSqbGynJJNNy87+tiXrsHBgCTwuF6T0oSjl05KcnJ3Ih48BeC6flm0dbXKGcPrQFx+Z3bT1iW+f5OTidEgyBH+mJCeqyTWRRwTu5/ZttEIapI69HJMnPzyRB10PIkuBMurGfhuzbY9Pju1LIaKzh1kbzRvbG1Ukz63MysxSMiB5vkKyP8lG8WzkmfT19UXmSBl1fvt2IiQYWXDJhZh8KWejcmJyQnp6eiITrgfaTvwxYfsiIUTzbkhyKpSLhdV5mVsOSG5FFE/+OSkP+x6G8xgYGJDh4WELnrWcNrT1+7cDl2MmrE4iCxVy8zYSB38crCKvu7tbhoaGZHR0VNLptAXPlFHntqVvdn9HCuWAZCIZuQg0eUWW1herpeIWUTz17xvp6uoKxh0clPPzczaYKqOMOtrQNg6SQ4LZ0NBLZIHI9cmFPIi8uLjw511lU1NTVUQTLZDMC+PFMQYb33pmTVY2lgOpqBHF/kSvg0YuL9o1nYdrzFHn5vtpNUKCWb5sSmguS9slt7+/v2ZE1DNeAn20P77wiSYzRkUqnCheMlG8MN2UTKCrdhwTnR/PzqrmUotgTCO53ZocEkwqdpA/sBsamuuSe13U1jKfZDSZjc9KhRkrnQ2i2GrxWqDFKhONEqwbWiNBQFv60Nf310qEBNvoNRGGNOiGxlIvFov+3G5skKxygU98k8JpFKe2gih2M4pmZAL/bGK+IRf6gn3pwHTj8/21EiHB6GPBRC+pmE4Kzb2tqd4BUjhWiGrx5mXa5spEswSTKfim4yp8o09sBHNCKxqdJJflN5HnSgPZArrFWwcu+X7d+Ph4WIdpFOMbLebEF5EJk7LZbMLRYX+y9fBJEMzmxhLWQ4S7pCDQnyyAzGQyGSn3++tSxTcnPqSIvJiUbT2zbrMJdFjTtWYI7niJ4D7h5KwcTsiNQt2sent77eYA4Tyz/LVOMw0I1zo1VyY4VjNWRYcDgjVda4bgqzY5Hde32Dc5cl/uFXRCkKimZbU0+ao6NXcFMAY58d7RXssIdtM03+oRHHua9ikTDBo5aKj2xnrQuKlEsPGRuvEMqa5E+HVq7ZYI0PFH5as2uas2sqvq1DRigk2uZMdq5SangGT3soeXzjwY3z303Mllj6ZpekQmtXLNT8XcCIVkLffrMCIan5qmMZamaWvp26dpPjryulIPGu4x2c9nm7F6B43ty4MGV5d60Gj2JNfJCAnePax9VK6lZTe1uI7KnYyQYPey580/f4dR17LLHrMy8M1lD2PplaV78d7sZU8nIyQYjDwfCa8rn/70tIrkRi59iPqa15XG94uXL8LyLwiVH8O//GzTqNJp4xfu1NHGvXB/9N0jKw3k2bzAGoN/Cagu+NUQwWEAkt1IBo1+MoLcgvH1+q/X/qBtgWtumd/G79dmRAoCkolks7TR5IY/ek7qR89cbOSCesTq8x2QCyIFFsiF+9ke0q77bM+XC/vZnv9HmL5xy4Jrter8spgQKQjxzbdfS3IuaVM48mQOI8EfT8rOH0/Ktsz948nMfFIef/844q/dcEn0CfV/x4hIQQSQ9er3V5LKpJy/Tl2Cv06ZMupocxfEKlyrVeeXxYRIwT1aCfNiv4oU3qMlYNH8D8YjNDMPmXCyAAAAAElFTkSuQmCC
