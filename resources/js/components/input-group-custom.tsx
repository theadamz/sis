import * as React from 'react';
import { InputGroup, InputGroupAddon, InputGroupInput } from './ui/input-group';

interface InputGroupProps {
    error?: string;
    showErrorMessage?: boolean;
    appendComponent?: React.ReactNode;
    prependComponent?: React.ReactNode;
}

function InputGroupCustom({
    className,
    type,
    error,
    showErrorMessage = true,
    prependComponent,
    appendComponent,
    ...props
}: React.ComponentProps<'input'> & InputGroupProps) {
    return (
        <>
            <InputGroup>
                <InputGroupInput id="input-group-url" placeholder="example.com" {...props} error={error} showErrorMessage={showErrorMessage} />
                {prependComponent && <InputGroupAddon>{prependComponent}</InputGroupAddon>}
                {appendComponent && <InputGroupAddon align="inline-end">{appendComponent}</InputGroupAddon>}
            </InputGroup>
        </>
    );
}

export { InputGroupCustom };
