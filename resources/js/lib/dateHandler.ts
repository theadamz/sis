import { SharedPageProps } from '@inertiajs/core';
import { usePage } from '@inertiajs/react';
import { DateTime } from 'luxon';

export const dateJSToFormat = (date: Date, toFormat: string): string => {
    const { props } = usePage<SharedPageProps>();
    return DateTime.fromJSDate(date, { zone: props.auth.user.timezone }).toFormat(toFormat);
};

export const dateJSFormat = (value: Date): string => {
    const { props } = usePage<SharedPageProps>();
    return DateTime.fromJSDate(value, { zone: props.auth.user.timezone }).toFormat(props.config.date_format);
};

export const timeJSFormat = (value: Date): string => {
    const { props } = usePage<SharedPageProps>();
    return DateTime.fromJSDate(value, { zone: props.auth.user.timezone }).toFormat(props.config.time_format);
};

export const dateTimeJSFormat = (value: Date): string => {
    const { props } = usePage<SharedPageProps>();
    return DateTime.fromJSDate(value, { zone: props.auth.user.timezone }).toFormat(props.config.datetime_format);
};
